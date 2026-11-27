package com.team.kanban.board;

import com.team.kanban.authentication.RequiresVerifiedEmail;
import com.team.kanban.board.BoardDtos.AddMemberRequest;
import com.team.kanban.board.BoardDtos.ChangeRoleRequest;
import com.team.kanban.board.BoardDtos.MemberResponse;
import com.team.kanban.board.BoardDtos.TransferOwnershipRequest;
import com.team.kanban.common.ApiError;
import com.team.kanban.user.User;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.Response.Status;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Path("/api/boards/{boardId}/members")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class BoardMemberResource {

	@Inject
	BoardAccess boardAccess;

	@PathParam("boardId")
	Long boardId;

	@GET
	public List<MemberResponse> listMembers() {
		boardAccess.require(boardId, BoardRole.GUEST);
		return membersOfBoard();
	}

	@POST
	@Transactional
	@RequiresVerifiedEmail
	public Response addMember(AddMemberRequest request) {
		boardAccess.require(boardId, BoardRole.ADMIN);

		if (request == null || request.email() == null || request.email().isBlank()) {
			throw ApiError.of(Status.BAD_REQUEST, "Enter an email address.");
		}

		User user = User.findByEmail(request.email().trim());
		if (user == null) {
			throw ApiError.of(Status.NOT_FOUND, "No account uses that email address.");
		}
		if (BoardMember.findMember(boardId, user.userId).isPresent()) {
			throw ApiError.of(Status.CONFLICT, user.username + " is already on this board.");
		}

		BoardMember membership = new BoardMember();
		membership.boardId = boardId;
		membership.userId = user.userId;
		membership.role = BoardRole.GUEST;
		membership.persist();

		return Response.status(Status.CREATED).entity(toResponse(membership, user)).build();
	}

	@PATCH
	@Path("/{userId}")
	@Transactional
	@RequiresVerifiedEmail
	public MemberResponse changeRole(@PathParam("userId") Long userId, ChangeRoleRequest request) {
		BoardMember actor = boardAccess.require(boardId, BoardRole.ADMIN);

		if (request == null || request.role() == null) {
			throw ApiError.of(Status.BAD_REQUEST, "Choose a role.");
		}
		if (actor.userId.equals(userId)) {
			throw ApiError.of(Status.BAD_REQUEST, "You can't change your own role.");
		}

		BoardMember target = findTarget(userId);
		if (request.role() == BoardRole.OWNER) {
			throw ApiError.of(Status.BAD_REQUEST, "Use Transfer Ownership to make someone the owner.");
		}
		if (!boardAccess.canAssign(actor.role, target.role, request.role())) {
			throw ApiError.of(Status.FORBIDDEN, "You don't have permission to give that role.");
		}

		target.role = request.role();
		return toResponse(target, User.findById(target.userId));
	}

	@DELETE
	@Path("/{userId}")
	@Transactional
	public Response removeMember(@PathParam("userId") Long userId) {
		BoardMember actor = boardAccess.require(boardId, BoardRole.GUEST);
		BoardMember target = findTarget(userId);

		if (actor.userId.equals(userId)) {
			if (actor.role == BoardRole.OWNER) {
				throw ApiError.of(Status.BAD_REQUEST, "Transfer ownership before leaving the board.");
			}
		} else if (!boardAccess.canRemove(actor.role, target.role)) {
			throw ApiError.of(Status.FORBIDDEN, "You don't have permission to remove that member.");
		}

		target.delete();
		return Response.noContent().build();
	}

	@POST
	@Path("/transfer-ownership")
	@Transactional
	@RequiresVerifiedEmail
	public List<MemberResponse> transferOwnership(TransferOwnershipRequest request) {
		BoardMember owner = boardAccess.require(boardId, BoardRole.OWNER);

		if (request == null || request.userId() == null) {
			throw ApiError.of(Status.BAD_REQUEST, "Choose who to transfer ownership to.");
		}
		if (owner.userId.equals(request.userId())) {
			throw ApiError.of(Status.BAD_REQUEST, "You already own this board.");
		}

		BoardMember newOwner = findTarget(request.userId());
		newOwner.role = BoardRole.OWNER;
		owner.role = BoardRole.ADMIN;

		return membersOfBoard();
	}

	private BoardMember findTarget(Long userId) {
		return BoardMember.findMember(boardId, userId)
				.orElseThrow(() -> ApiError.of(Status.NOT_FOUND, "That user isn't on this board."));
	}

	private List<MemberResponse> membersOfBoard() {
		List<BoardMember> memberships = BoardMember.listForBoard(boardId);
		List<Long> userIds = memberships.stream().map((membership) -> membership.userId).toList();

		Map<Long, User> usersById = User.<User>list("userId in ?1", userIds).stream()
				.collect(Collectors.toMap((user) -> user.userId, Function.identity()));

		return memberships.stream()
				.map((membership) -> toResponse(membership, usersById.get(membership.userId)))
				.sorted(Comparator.comparing(MemberResponse::role).reversed()
						.thenComparing(MemberResponse::username, String.CASE_INSENSITIVE_ORDER))
				.toList();
	}

	private MemberResponse toResponse(BoardMember membership, User user) {
		return new MemberResponse(user.userId, user.username, user.userEmail, membership.role);
	}
}
