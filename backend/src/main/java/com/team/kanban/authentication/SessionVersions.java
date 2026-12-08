package com.team.kanban.authentication;

import com.team.kanban.user.User;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.context.control.ActivateRequestContext;
import jakarta.json.JsonNumber;
import org.eclipse.microprofile.jwt.JsonWebToken;

@ApplicationScoped
public class SessionVersions {

	public static final String CLAIM = "sessionVersion";

	@ActivateRequestContext
	public boolean isCurrent(JsonWebToken token) {
		User user = User.findById(Long.valueOf(token.getSubject()));
		return user != null && user.sessionVersion == versionIn(token);
	}

	private static int versionIn(JsonWebToken token) {
		Object claim = token.getClaim(CLAIM);
		if (claim instanceof JsonNumber number) {
			return number.intValue();
		}
		if (claim instanceof Number number) {
			return number.intValue();
		}
		return 0;
	}
}
