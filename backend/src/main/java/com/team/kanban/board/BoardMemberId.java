package com.team.kanban.board;

import java.io.Serializable;
import java.util.Objects;

public class BoardMemberId implements Serializable {

	public Long userId;
	public Long boardId;

	public BoardMemberId() {
	}

	public BoardMemberId(Long userId, Long boardId) {
		this.userId = userId;
		this.boardId = boardId;
	}

	@Override
	public boolean equals(Object other) {
		if (this == other) {
			return true;
		}
		if (!(other instanceof BoardMemberId otherId)) {
			return false;
		}
		return Objects.equals(userId, otherId.userId) && Objects.equals(boardId, otherId.boardId);
	}

	@Override
	public int hashCode() {
		return Objects.hash(userId, boardId);
	}
}
