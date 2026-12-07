package com.team.kanban.authentication;

import com.team.kanban.common.ApiError;
import com.team.kanban.user.User;
import io.quarkus.elytron.security.common.BcryptUtil;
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

import java.util.List;
import java.util.Map;

@Path("/api/authentication/two-factor")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TwoFactorResource {

	@Inject
	CurrentUser currentUser;

	@Inject
	TwoFactorService twoFactorService;

	@POST
	@Path("/setup")
	@Transactional
	public Map<String, String> setUp(SetUpTwoFactorRequest request) {
		User user = signedInUser();
		if (user.totpEnabled) {
			throw ApiError.of(Status.CONFLICT, "Two-step verification is already on.");
		}
		requirePassword(user, request == null ? null : request.password());

		String secret = twoFactorService.newSecret();
		user.totpSecret = secret;
		user.lastTotpStep = null;
		return Map.of(
				"secret", secret,
				"qrCode", twoFactorService.qrCodeFor(user, secret)
		);
	}

	@POST
	@Path("/enable")
	@Transactional
	public Response enable(CodeRequest request) {
		User user = signedInUser();
		if (user.totpEnabled) {
			throw ApiError.of(Status.CONFLICT, "Two-step verification is already on.");
		}
		if (user.totpSecret == null) {
			throw ApiError.of(Status.BAD_REQUEST, "Start setting up two-step verification first.");
		}

		CodeCheck result = twoFactorService.check(user, request == null ? null : request.code(), false);
		if (result != CodeCheck.ACCEPTED) {
			return codeProblem(result);
		}

		user.totpEnabled = true;
		List<String> recoveryCodes = twoFactorService.replaceRecoveryCodes(user);
		return Response.ok(Map.of("recoveryCodes", recoveryCodes)).build();
	}

	@POST
	@Path("/disable")
	@Transactional
	public Response disable(DisableTwoFactorRequest request) {
		User user = signedInUser();
		if (!user.totpEnabled) {
			throw ApiError.of(Status.CONFLICT, "Two-step verification is already off.");
		}
		requirePassword(user, request == null ? null : request.password());

		CodeCheck result = twoFactorService.check(user, request.code(), true);
		if (result != CodeCheck.ACCEPTED) {
			return codeProblem(result);
		}

		user.totpEnabled = false;
		user.totpSecret = null;
		user.lastTotpStep = null;
		RecoveryCode.deleteForUser(user.userId);
		return Response.noContent().build();
	}

	// Shared with other endpoints that ask for a 2FA code, so the messages stay the same everywhere
	public static Response codeProblem(CodeCheck result) {
		if (result == CodeCheck.LOCKED) {
			return problem(Status.TOO_MANY_REQUESTS, "Too many incorrect codes. Try again in 15 minutes.");
		}
		return problem(Status.BAD_REQUEST, "That code isn't right. Check your authenticator app and try again.");
	}

	static Response problem(Status status, String message) {
		return Response.status(status)
				.type(MediaType.APPLICATION_JSON)
				.entity(Map.of("message", message))
				.build();
	}

	private User signedInUser() {
		User user = User.findById(currentUser.id(), LockModeType.PESSIMISTIC_WRITE);
		if (user == null) {
			throw ApiError.of(Status.UNAUTHORIZED, "Please sign in again.");
		}
		return user;
	}

	private static void requirePassword(User user, String password) {
		if (password == null || !BcryptUtil.matches(password, user.userPassword)) {
			throw ApiError.of(Status.BAD_REQUEST, "Incorrect password.");
		}
	}
}
