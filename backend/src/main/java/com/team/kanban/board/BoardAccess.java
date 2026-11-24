package com.team.kanban.board;

import com.team.kanban.authentication.CurrentUser;
import com.team.kanban.common.ApiError;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.core.Response.Status;

import java.util.Set;

@ApplicationScoped
public class BoardAccess {

	private static final Set<BoardRole> ADMIN_MANAGEABLE_ROLES = Set.of(BoardRole.GUEST, BoardRole.DEVELOPER);

	@Inject
	CurrentUser currentUser;

	public BoardMember require(Long boardId, BoardRole minimum) {
		BoardMember membership = BoardMember.findMember(boardId, currentUser.id())
				.orElseThrow(() -> ApiError.of(Status.NOT_FOUND, "Board not found."));

		if (!membership.role.atLeast(minimum)) {
			throw ApiError.of(Status.FORBIDDEN, "You don't have permission to do that on this board.");
		}
		return membership;
	}

	public boolean canAssign(BoardRole actorRole, BoardRole targetCurrentRole, BoardRole newRole) {
		if (newRole == BoardRole.OWNER || targetCurrentRole == BoardRole.OWNER) {
			return false;
		}
		if (actorRole == BoardRole.OWNER) {
			return true;
		}
		if (actorRole == BoardRole.ADMIN) {
			return ADMIN_MANAGEABLE_ROLES.contains(targetCurrentRole) && ADMIN_MANAGEABLE_ROLES.contains(newRole);
		}
		return false;
	}

	public boolean canRemove(BoardRole actorRole, BoardRole targetRole) {
		if (targetRole == BoardRole.OWNER) {
			return false;
		}
		if (actorRole == BoardRole.OWNER) {
			return true;
		}
		if (actorRole == BoardRole.ADMIN) {
			return ADMIN_MANAGEABLE_ROLES.contains(targetRole);
		}
		return false;
	}
}
