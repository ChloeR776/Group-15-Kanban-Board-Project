package com.team.kanban.authentication;

import com.team.kanban.authentication.PasswordResetRequests.NewPasswordRequest;
import com.team.kanban.authentication.PasswordResetRequests.ResetCodeRequest;
import com.team.kanban.authentication.PasswordResetRequests.ResetEmailRequest;
import com.team.kanban.authentication.PasswordResetRequests.ResetLinkRequest;
import com.team.kanban.common.ApiError;
import com.team.kanban.user.User;
import io.quarkus.elytron.security.common.BcryptUtil;
import jakarta.annotation.security.PermitAll;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.NewCookie;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.Response.Status;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.regex.Pattern;

@Path("/api/authentication/password-reset")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@PermitAll
public class PasswordResetResource {

	public static final Duration LINK_LIFETIME = Duration.ofMinutes(30);
	private static final Duration RESEND_WAIT = Duration.ofMinutes(1);
	private static final Pattern EMAIL_FORMAT = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
	private static final String INVALID_LINK = "This reset link is invalid or has expired. Please request a new one.";
	private static final SecureRandom RANDOM = new SecureRandom();

	@Inject
	TwoFactorService twoFactorService;

	@Inject
	Event<PasswordResetRequestedEvent> resetRequests;

	@POST
	@Transactional
	public Response requestReset(ResetEmailRequest request) {
		String email = request == null || request.email() == null ? "" : request.email().trim().toLowerCase();
		if (!EMAIL_FORMAT.matcher(email).matches()) {
			throw ApiError.of(Status.BAD_REQUEST, "Enter a valid email address.");
		}

		User user = User.findByEmail(email);
		if (user != null && !PasswordReset.requestedRecently(user.userId, LocalDateTime.now().minus(RESEND_WAIT))) {
			PasswordReset.deleteForUser(user.userId);
			String token = newToken();
			PasswordReset reset = new PasswordReset();
			reset.userId = user.userId;
			reset.tokenHash = sha256(token);
			reset.expiresAt = LocalDateTime.now().plus(LINK_LIFETIME);
			reset.persist();
			resetRequests.fire(new PasswordResetRequestedEvent(user.userEmail, token));
		}

		return Response.accepted(Map.of("message",
				"If an account is registered with this email, a reset link has been sent to its inbox.")).build();
	}

	@POST
	@Path("/check")
	@Transactional
	public Map<String, Boolean> checkLink(ResetLinkRequest request) {
		PasswordReset reset = usableReset(request == null ? null : request.token());
		User user = User.findById(reset.userId);
		return Map.of(
				"twoFactorRequired", user.totpEnabled,
				"codeVerified", reset.codeVerifiedAt != null
		);
	}

	@POST
	@Path("/code")
	@Transactional
	public Response submitCode(ResetCodeRequest request) {
		PasswordReset reset = usableReset(request == null ? null : request.token());
		User user = User.findById(reset.userId, LockModeType.PESSIMISTIC_WRITE);
		if (!user.totpEnabled) {
			throw ApiError.of(Status.CONFLICT, "Two-step verification isn't on for this account.");
		}

		CodeCheck result = twoFactorService.check(user, request.code(), true);
		if (result != CodeCheck.ACCEPTED) {
			return TwoFactorResource.codeProblem(result);
		}

		reset.codeVerifiedAt = LocalDateTime.now();
		return Response.noContent().build();
	}

	@POST
	@Path("/complete")
	@Transactional
	public Response complete(NewPasswordRequest request) {
		PasswordReset reset = usableReset(request == null ? null : request.token());
		User user = User.findById(reset.userId, LockModeType.PESSIMISTIC_WRITE);
		if (user.totpEnabled && reset.codeVerifiedAt == null) {
			throw ApiError.of(Status.FORBIDDEN, "Enter your authentication code first.");
		}

		String passwordProblem = PasswordRules.problemWith(request.password());
		if (passwordProblem != null) {
			throw ApiError.of(Status.BAD_REQUEST, passwordProblem);
		}
		if (!request.password().equals(request.confirmPassword())) {
			throw ApiError.of(Status.BAD_REQUEST, "Passwords don't match.");
		}

		user.userPassword = BcryptUtil.bcryptHash(request.password());
		user.sessionVersion++;
		PasswordReset.deleteForUser(user.userId);

		NewCookie signedOut = new NewCookie.Builder("token")
				.value("").path("/").maxAge(0)
				.httpOnly(true)
				.sameSite(NewCookie.SameSite.STRICT)
				.build();
		return Response.noContent().cookie(signedOut).build();
	}

	private static PasswordReset usableReset(String token) {
		if (token == null || token.isBlank()) {
			throw ApiError.of(Status.NOT_FOUND, INVALID_LINK);
		}
		PasswordReset reset = PasswordReset.findByTokenHash(sha256(token));
		if (reset == null || !reset.isUsable()) {
			throw ApiError.of(Status.NOT_FOUND, INVALID_LINK);
		}
		return reset;
	}

	private static String newToken() {
		byte[] bytes = new byte[32];
		RANDOM.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private static String sha256(String value) {
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}
}
