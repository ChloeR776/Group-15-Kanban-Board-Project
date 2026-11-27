package com.team.kanban.authentication;

import java.util.ArrayList;
import java.util.List;

public final class PasswordRules {

	public static final int MINIMUM_LENGTH = 8;

	private PasswordRules() {
	}

	public static List<String> unmetRules(String password) {
		List<String> unmet = new ArrayList<>();
		if (password == null) {
			password = "";
		}

		if (password.length() < MINIMUM_LENGTH) {
			unmet.add("at least " + MINIMUM_LENGTH + " characters");
		}
		if (password.chars().noneMatch(Character::isUpperCase)) {
			unmet.add("an uppercase letter");
		}
		if (password.chars().noneMatch(Character::isLowerCase)) {
			unmet.add("a lowercase letter");
		}
		if (password.chars().noneMatch(Character::isDigit)) {
			unmet.add("a number");
		}
		if (password.chars().allMatch(Character::isLetterOrDigit)) {
			unmet.add("a special character");
		}
		return unmet;
	}

	public static String problemWith(String password) {
		List<String> unmet = unmetRules(password);
		if (unmet.isEmpty()) {
			return null;
		}
		return "Password needs " + String.join(", ", unmet) + ".";
	}
}
