package com.team.kanban.board;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;

import java.util.List;
import java.util.Optional;

@Entity
@Table(name = "Board_Users")
@IdClass(BoardMemberId.class)
public class BoardMember extends PanacheEntityBase {

	@Id
	@Column(name = "userId")
	public Long userId;

	@Id
	@Column(name = "boardId")
	public Long boardId;

	@Column(name = "userRole")
	@Convert(converter = BoardRoleConverter.class)
	public BoardRole role;

	public static Optional<BoardMember> findMember(Long boardId, Long userId) {
		return find("boardId = ?1 and userId = ?2", boardId, userId).firstResultOptional();
	}

	public static List<BoardMember> listForBoard(Long boardId) {
		return list("boardId", boardId);
	}

	public static List<BoardMember> listForUser(Long userId) {
		return list("userId", userId);
	}
}
