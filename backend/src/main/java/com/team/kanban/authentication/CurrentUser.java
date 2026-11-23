package com.team.kanban.authentication;

import jakarta.enterprise.context.RequestScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.NotAuthorizedException;
import org.eclipse.microprofile.jwt.JsonWebToken;

@RequestScoped
public class CurrentUser {

	@Inject
	JsonWebToken jwt;

	public Long id() {
		if (jwt == null || jwt.getSubject() == null) {
			throw new NotAuthorizedException("Bearer");
		}
		return Long.valueOf(jwt.getSubject());
	}
}
