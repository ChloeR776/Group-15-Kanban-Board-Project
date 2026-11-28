package com.team.kanban.board;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class BoardRoleConverter implements AttributeConverter<BoardRole, String> {

	@Override
	public String convertToDatabaseColumn(BoardRole role) {
		return role == null ? null : role.databaseValue();
	}

	@Override
	public BoardRole convertToEntityAttribute(String value) {
		return value == null ? null : BoardRole.fromDatabaseValue(value);
	}
}
