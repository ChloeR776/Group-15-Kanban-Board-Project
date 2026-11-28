package com.team.kanban.authentication;

import com.team.kanban.common.ApiError;
import com.team.kanban.user.User;
import jakarta.annotation.Priority;
import jakarta.inject.Inject;
import jakarta.interceptor.AroundInvoke;
import jakarta.interceptor.Interceptor;
import jakarta.interceptor.InvocationContext;
import jakarta.ws.rs.core.Response.Status;
import org.eclipse.microprofile.config.inject.ConfigProperty;

@RequiresVerifiedEmail
@Interceptor
@Priority(Interceptor.Priority.APPLICATION)
public class VerifiedEmailInterceptor {

	@ConfigProperty(name = "kanban.email-verification.required", defaultValue = "false")
	boolean verificationRequired;

	@Inject
	CurrentUser currentUser;

	@AroundInvoke
	Object checkEmailVerified(InvocationContext context) throws Exception {
		if (verificationRequired) {
			User user = User.findById(currentUser.id());
			if (user == null || !user.emailVerified) {
				throw ApiError.of(Status.FORBIDDEN, "Please verify your email address first.");
			}
		}
		return context.proceed();
	}
}
