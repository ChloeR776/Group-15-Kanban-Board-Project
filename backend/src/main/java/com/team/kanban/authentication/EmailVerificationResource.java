package com.team.kanban.authentication;

import com.team.kanban.common.ApiError;
import com.team.kanban.user.User;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.Response.Status;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Map;

@Path("/api/authentication/email-verification")
@Produces(MediaType.APPLICATION_JSON)
public class EmailVerificationResource {

	private static final Duration RESEND_WAIT = Duration.ofMinutes(1);
	private static final String INVALID_LINK = "This verification link is invalid or has expired. Sign in and send a new one.";

	@Inject
	CurrentUser currentUser;

	@Inject
	EmailVerificationService emailVerificationService;

	@POST
	@Transactional
	public Response resend() {
		User user = User.findById(currentUser.id(), LockModeType.PESSIMISTIC_WRITE);
		if (user.emailVerified) {
			throw ApiError.of(Status.CONFLICT, "Your email address is already verified.");
		}
		if (EmailVerification.sentRecently(user.userId, LocalDateTime.now().minus(RESEND_WAIT))) {
			throw ApiError.of(Status.TOO_MANY_REQUESTS, "We've just sent you an email. Wait a minute before asking for another.");
		}

		emailVerificationService.sendLink(user);
		return Response.accepted(Map.of("message", "Verification email sent to " + user.userEmail + ".")).build();
	}

	@POST
	@Path("/confirm")
	@PermitAll
	@Consumes(MediaType.APPLICATION_JSON)
	@Transactional
	public Response confirm(VerifyEmailRequest request) {
		String token = request == null ? null : request.token();
		if (token == null || token.isBlank()) {
			throw ApiError.of(Status.NOT_FOUND, INVALID_LINK);
		}
		EmailVerification verification = EmailVerification.findByTokenHash(SecureTokens.sha256(token));
		if (verification == null || !verification.isUsable()) {
			throw ApiError.of(Status.NOT_FOUND, INVALID_LINK);
		}

		User user = User.findById(verification.userId);
		user.emailVerified = true;
		EmailVerification.deleteForUser(user.userId);
		return Response.noContent().build();
	}
}
