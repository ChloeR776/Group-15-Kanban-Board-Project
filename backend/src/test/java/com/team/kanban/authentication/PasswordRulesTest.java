package com.team.kanban.authentication;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class PasswordRulesTest {

	@Test
	void strongPasswordPasses() {
		assertNull(PasswordRules.problemWith("Str0ng!Pass"));
	}

	@Test
	void shortPasswordFails() {
		assertEquals(List.of("at least 8 characters"), PasswordRules.unmetRules("Ab1!"));
	}

	@Test
	void missingSpecialCharacterFails() {
		assertEquals(List.of("a special character"), PasswordRules.unmetRules("Str0ngPass"));
	}

	@Test
	void nullPasswordFailsEveryRule() {
		assertEquals(5, PasswordRules.unmetRules(null).size());
	}
}
