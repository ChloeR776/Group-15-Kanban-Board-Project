package com.team.kanban.board;

import com.team.kanban.authentication.CurrentUser;
import com.team.kanban.board.BoardDtos.BoardDetails;
import com.team.kanban.board.BoardDtos.BoardSummary;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Path("/api/boards")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
public class BoardResource {

	@Inject
	CurrentUser currentUser;

	@Inject
	BoardAccess boardAccess;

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
}
