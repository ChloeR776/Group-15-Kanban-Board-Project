package com.team.kanban.board;

import java.util.Arrays;

public enum BoardRole {
	GUEST("Guest"),
	DEVELOPER("Developer"),
	ADMIN("Administrator"),
	OWNER("Owner");

	private final String databaseValue;

	BoardRole(String databaseValue) {
		this.databaseValue = databaseValue;
	}

	public String databaseValue() {
		return databaseValue;
	}

	public boolean atLeast(BoardRole minimum) {
		return ordinal() >= minimum.ordinal();
	}

	public static BoardRole fromDatabaseValue(String value) {
		return Arrays.stream(values())
				.filter((role) -> role.databaseValue.equals(value))
				.findFirst()
				.orElseThrow(() -> new IllegalArgumentException("Unknown board role: " + value));
	}
}
