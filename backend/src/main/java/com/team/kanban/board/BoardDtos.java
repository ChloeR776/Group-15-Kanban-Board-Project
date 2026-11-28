package com.team.kanban.board;

public final class BoardDtos {

	private BoardDtos() {
	}

	public record BoardSummary(Long id, String name, BoardRole role) {
	}

	// Body sent by the frontend when creating or renaming a board
	public record BoardNameRequest(String name) {
	}

	public record BoardDetails(
			Long id,
			String name,
			String presentationLink,
			String demoLink,
			String reportLink,
			String documentationLink,
			BoardRole role
	) {
	}

	public record MemberResponse(Long userId, String username, String email, BoardRole role) {
	}

	public record AddMemberRequest(String email) {
	}

	public record ChangeRoleRequest(BoardRole role) {
	}

	public record TransferOwnershipRequest(Long userId) {
	}
}
