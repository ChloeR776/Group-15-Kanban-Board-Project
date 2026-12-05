package com.team.kanban.board;

import com.team.kanban.authentication.CodeCheck;
import com.team.kanban.authentication.CodeRequest;
import com.team.kanban.authentication.CurrentUser;
import com.team.kanban.authentication.RequiresVerifiedEmail;
import com.team.kanban.authentication.TwoFactorResource;
import com.team.kanban.authentication.TwoFactorService;
import com.team.kanban.board.BoardDtos.BoardDetails;
import com.team.kanban.board.BoardDtos.BoardSummary;
import com.team.kanban.board.BoardDtos.BoardNameRequest;
import com.team.kanban.common.ApiError;
import com.team.kanban.user.User;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.Response.Status;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Path("/api/boards")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class BoardResource {

	// Longest board name allowed when creating or renaming a board
	static final int MAXIMUM_NAME_LENGTH = 100;

	@Inject
	CurrentUser currentUser;

	@Inject
	BoardAccess boardAccess;

	@Inject
	TwoFactorService twoFactorService;

	@GET
	public List<BoardSummary> listMyBoards() {
		Map<Long, BoardRole> roleByBoardId = BoardMember.listForUser(currentUser.id()).stream()
				.collect(Collectors.toMap((membership) -> membership.boardId, (membership) -> membership.role));

		if (roleByBoardId.isEmpty()) {
			return List.of();
		}

		List<Board> boards = Board.list("id in ?1", roleByBoardId.keySet());
		return boards.stream()
				.map((board) -> new BoardSummary(board.id, board.name, roleByBoardId.get(board.id)))
				.sorted(Comparator.comparing(BoardSummary::name, String.CASE_INSENSITIVE_ORDER))
				.toList();
	}

	/**
	 * Creates a board and makes the current user its Owner.
	 * Both rows are saved in one transaction, so a board never exists without an Owner.
	 */
	@POST
	@Transactional
	@RequiresVerifiedEmail
	public Response createBoard(BoardNameRequest request) {
		String name = validBoardName(request);

		// Save the board first so it gets an id
		Board board = new Board();
		board.name = name;
		board.persist();

		// Link the creator to the new board as Owner
		BoardMember ownership = new BoardMember();
		ownership.boardId = board.id;
		ownership.userId = currentUser.id();
		ownership.role = BoardRole.OWNER;
		ownership.persist();

		BoardSummary created = new BoardSummary(board.id, board.name, ownership.role);
		return Response.status(Status.CREATED).entity(created).build();
	}

	// Trims the name and rejects it if it is missing, blank or too long
	private String validBoardName(BoardNameRequest request) {
		String name = request == null || request.name() == null ? "" : request.name().trim();
		if (name.isEmpty()) {
			throw ApiError.of(Status.BAD_REQUEST, "Board name is required.");
		}
		if (name.length() > MAXIMUM_NAME_LENGTH) {
			throw ApiError.of(Status.BAD_REQUEST, "Board name must be " + MAXIMUM_NAME_LENGTH + " characters or fewer.");
		}
		return name;
	}

	@GET
	@Path("/{boardId}")
	public BoardDetails getBoard(@PathParam("boardId") Long boardId) {
		BoardMember membership = boardAccess.require(boardId, BoardRole.GUEST);
		Board board = Board.findById(boardId);
		if (board == null) {
			throw new NotFoundException();
		}

		return new BoardDetails(
				board.id,
				board.name,
				board.presentationLink,
				board.demoLink,
				board.reportLink,
				board.documentationLink,
				membership.role
		);
	}

	// Renames a board. Owners and Admins can do this; the name follows the same rules as creating
	@PATCH
	@Path("/{boardId}")
	@Transactional
	@RequiresVerifiedEmail
	public BoardSummary renameBoard(@PathParam("boardId") Long boardId, BoardNameRequest request) {
		// Non-members get "Board not found" and Guests get "no permission"
		BoardMember membership = boardAccess.require(boardId, BoardRole.ADMIN);
		Board board = Board.findById(boardId);
		board.name = validBoardName(request);
		return new BoardSummary(board.id, board.name, membership.role);
	}

	/**
	 * Deletes a board along with its tasks and members. Only the Owner can do this.
	 * Everything is removed in one transaction, so a failed delete leaves the board untouched.
	 */
	@DELETE
	@Path("/{boardId}")
	@Transactional
	@RequiresVerifiedEmail
	public Response deleteBoard(@PathParam("boardId") Long boardId, CodeRequest request) {
		// Non-members get "Board not found" and other roles get "no permission"
		boardAccess.require(boardId, BoardRole.OWNER);

		// Owners with 2FA turned on must give a code before the board is deleted
		User owner = User.findById(currentUser.id(), LockModeType.PESSIMISTIC_WRITE);
		if (owner.totpEnabled) {
			String code = request == null ? null : request.code();
			if (code == null || code.isBlank()) {
				throw ApiError.of(Status.BAD_REQUEST, "Enter the code from your authenticator app to delete this board.");
			}
			// Returned instead of thrown so the failed attempt is still counted towards the lockout
			CodeCheck result = twoFactorService.check(owner, code, true);
			if (result != CodeCheck.ACCEPTED) {
				return TwoFactorResource.codeProblem(result);
			}
		}

		// Remove rows that point at the board first, so the database allows the board delete
		Board.getEntityManager()
				.createNativeQuery("DELETE FROM Task WHERE assignedBoard = :boardId")
				.setParameter("boardId", boardId)
				.executeUpdate();
		BoardMember.delete("boardId", boardId);
		Board.deleteById(boardId);
		return Response.noContent().build();
	}

	public record LinksRequest(String presentationLink, String demoLink,
							   String reportLink, String documentationLink) {}

	@PUT
	@Path("/{boardId}/links")
	@Consumes(MediaType.APPLICATION_JSON)
	@Transactional
	public BoardDetails updateLinks(@PathParam("boardId") Long boardId, LinksRequest req) {
		BoardMember membership = boardAccess.require(boardId, BoardRole.ADMIN);
		Board board = Board.findById(boardId);
		if (board == null) throw new NotFoundException();

		board.presentationLink = clean(req.presentationLink());
		board.demoLink = clean(req.demoLink());
		board.reportLink = clean(req.reportLink());
		board.documentationLink = clean(req.documentationLink());

		return new BoardDetails(board.id, board.name, board.presentationLink, board.demoLink,
				board.reportLink, board.documentationLink, membership.role);
	}

	private static String clean(String url) {
		if (url == null || url.isBlank()) return null;
		String trimmed = url.trim();
		if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://"))
			throw new BadRequestException("Links must start with http:// or https://");
		return trimmed;
	}
}
