package com.team.kanban.common;

import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.Map;

public final class ApiError {

	private ApiError() {
	}

	public static WebApplicationException of(Response.Status status, String message) {
		Response response = Response.status(status)
				.type(MediaType.APPLICATION_JSON)
				.entity(Map.of("message", message))
				.build();
		return new WebApplicationException(message, response);
	}
}
