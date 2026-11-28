package com.team.kanban.board;

import org.junit.jupiter.api.Test;

import static com.team.kanban.board.BoardRole.*;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BoardAccessTest {

	private final BoardAccess boardAccess = new BoardAccess();

	@Test
	void rolesRankInOrder() {
		assertTrue(OWNER.atLeast(ADMIN));
		assertTrue(DEVELOPER.atLeast(DEVELOPER));
		assertFalse(GUEST.atLeast(DEVELOPER));
	}

	@Test
	void adminStoredAsAdministrator() {
		assertEquals("Administrator", ADMIN.databaseValue());
		assertEquals(ADMIN, BoardRole.fromDatabaseValue("Administrator"));
	}

	@Test
	void unknownRoleThrows() {
		assertThrows(IllegalArgumentException.class, () -> BoardRole.fromDatabaseValue("Manager"));
	}

	@Test
	void ownerCanAssignAdmin() {
		assertTrue(boardAccess.canAssign(OWNER, GUEST, ADMIN));
	}

	@Test
	void adminCanSwapGuestAndDeveloper() {
		assertTrue(boardAccess.canAssign(ADMIN, GUEST, DEVELOPER));
		assertTrue(boardAccess.canAssign(ADMIN, DEVELOPER, GUEST));
	}

	@Test
	void adminCannotPromoteToAdmin() {
		assertFalse(boardAccess.canAssign(ADMIN, DEVELOPER, ADMIN));
	}

	@Test
	void adminCannotChangeAdmin() {
		assertFalse(boardAccess.canAssign(ADMIN, ADMIN, GUEST));
	}

	@Test
	void nobodyAssignsOwner() {
		assertFalse(boardAccess.canAssign(OWNER, ADMIN, OWNER));
	}

	@Test
	void developerCannotAssign() {
		assertFalse(boardAccess.canAssign(DEVELOPER, GUEST, DEVELOPER));
	}

	@Test
	void ownerCanRemoveAdmin() {
		assertTrue(boardAccess.canRemove(OWNER, ADMIN));
	}

	@Test
	void adminCanRemoveDeveloper() {
		assertTrue(boardAccess.canRemove(ADMIN, DEVELOPER));
	}

	@Test
	void adminCannotRemoveAdmin() {
		assertFalse(boardAccess.canRemove(ADMIN, ADMIN));
	}

	@Test
	void ownerCannotBeRemoved() {
		assertFalse(boardAccess.canRemove(OWNER, OWNER));
	}
}
