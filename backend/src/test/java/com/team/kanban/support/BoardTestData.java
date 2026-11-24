package com.team.kanban.support;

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
}
