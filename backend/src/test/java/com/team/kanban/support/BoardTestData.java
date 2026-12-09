package com.team.kanban.support;

import com.team.kanban.board.Board;
import com.team.kanban.board.BoardMember;
import com.team.kanban.board.BoardRole;
import com.team.kanban.task.Task;
import com.team.kanban.user.User;

import java.time.LocalDateTime;
import java.util.UUID;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class BoardTestData {

	@Inject
	EntityManager entityManager;

	@Transactional
	public void resetBoardOne() {
		entityManager.createNativeQuery("DELETE FROM Board_Users WHERE boardId = 1").executeUpdate();
		entityManager.createNativeQuery("""
				INSERT INTO Board_Users (boardId, userId, userRole) VALUES
				(1, 1, 'Owner'),
				(1, 2, 'Administrator'),
				(1, 3, 'Developer'),
				(1, 4, 'Guest')
				""").executeUpdate();
	}

	@Transactional
	public Board reloadBoard(Long boardId) {
		return Board.findById(boardId);
	}

	@Transactional
	public void setLinks(Long boardId, String presentation, String demo, String report, String documentation) {
		Board b = Board.findById(boardId);
		b.presentationLink = presentation;
		b.demoLink = demo;
		b.reportLink = report;
		b.documentationLink = documentation;
	}

	@Transactional
	public User user(String name) {
		String unique = UUID.randomUUID().toString().substring(0, 8);
		User u = new User();
		u.username = name + "-" + unique;
		u.userEmail = name.toLowerCase() + "-" + unique + "@test.com";
		u.userPassword = "not-a-real-hash";
		u.persist();
		return u;
	}

	@Transactional
	public Board board(String name) {
		Board b = new Board();
		b.name = name + "-" + UUID.randomUUID().toString().substring(0, 8);
		b.persist();
		return b;
	}

	@Transactional
	public void member(Board board, User user, BoardRole role) {
		BoardMember m = new BoardMember();
		m.boardId = board.id;
		m.userId = user.userId;
		m.role = role;
		m.persist();
	}

	@Transactional
	public Task task(Board board, String title, String context, String aiTool) {
		Task t = new Task();
		t.boardId = board.id;
		t.title = title;
		t.status = "to-do";
		t.context = context;
		t.aiToolUsed = aiTool;
		t.persist();
		return t;
	}

	@Transactional
	public Task reloadTask(Long taskId) {
		return Task.findById(taskId);
	}

	@Transactional
	public void setAiContextUpdatedAt(Long taskId, LocalDateTime value) {
		Task t = Task.findById(taskId);
		t.aiContextUpdatedAt = value;
	}

	@Transactional
	public void member(Board board, Long userId, BoardRole role) {
		BoardMember m = new BoardMember();
		m.boardId = board.id;
		m.userId = userId;
		m.role = role;
		m.persist();
	}
}
