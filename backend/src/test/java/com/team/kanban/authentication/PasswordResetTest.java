package com.team.kanban.authentication;

import com.team.kanban.support.LinkClock;
import com.team.kanban.support.MailLinks;
import com.team.kanban.support.TestSession;
import com.team.kanban.support.TwoFactorSession;
import com.team.kanban.support.TwoFactorSession.EnabledAccount;
import io.quarkus.mailer.MockMailbox;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.response.ValidatableResponse;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.junit.jupiter.api.Assertions.assertEquals;

@QuarkusTest
class PasswordResetTest {

	private static final String RESET_PATH = "/api/authentication/password-reset";
	private static final String CHANGED_PASSWORD = "N3w!Password";
	private static final String SAME_REPLY = "If an account is registered with this email, a reset link has been sent to its inbox.";

	@Inject
	MockMailbox mailbox;

	@Inject
	LinkClock linkClock;

	private static ValidatableResponse post(String path, Map<String, String> body) {
		return given()
				.contentType(ContentType.JSON)
				.body(body)
				.when().post(RESET_PATH + path)
				.then();
	}

	private static ValidatableResponse requestReset(String email) {
		return post("", Map.of("email", email));
	}

	private static ValidatableResponse check(String token) {
		return post("/check", Map.of("token", token));
	}

	private static ValidatableResponse submitCode(String token, String code) {
		return post("/code", Map.of("token", token, "code", code));
	}

	private static ValidatableResponse complete(String token, String password, String confirmPassword) {
		return post("/complete", Map.of("token", token, "password", password, "confirmPassword", confirmPassword));
	}

	private static ValidatableResponse complete(String token) {
		return complete(token, CHANGED_PASSWORD, CHANGED_PASSWORD);
	}

	private static ValidatableResponse login(String email, String password) {
		return given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", email, "password", password))
				.when().post("/api/authentication/login")
				.then();
	}

	private String resetLinkFor(String email) {
		requestReset(email).statusCode(202);
		return MailLinks.latestToken(mailbox, email, "reset-password");
	}

	@Test
	void resetChangesPassword() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);
		String token = resetLinkFor(email);

		check(token)
				.statusCode(200)
				.body("twoFactorRequired", equalTo(false));
		complete(token).statusCode(204);

		login(email, TestSession.NEW_PASSWORD).statusCode(401);
		login(email, CHANGED_PASSWORD).statusCode(200);
	}

	@Test
	void unknownEmailGetsSameReply() {
		String email = TestSession.newEmail();

		requestReset(email)
				.statusCode(202)
				.body("message", equalTo(SAME_REPLY));
		assertEquals(0, MailLinks.count(mailbox, email, "reset-password"));
	}

	@Test
	void badEmailRejected() {
		requestReset("not-an-email").statusCode(400);
	}

	@Test
	void secondRequestSendsNoEmail() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);

		requestReset(email).statusCode(202);
		requestReset(email)
				.statusCode(202)
				.body("message", equalTo(SAME_REPLY));
		assertEquals(1, MailLinks.count(mailbox, email, "reset-password"));
	}

	@Test
	void usedLinkRejected() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);
		String token = resetLinkFor(email);

		complete(token).statusCode(204);

		check(token).statusCode(404);
		complete(token, "An0ther!Pass", "An0ther!Pass").statusCode(404);
		login(email, CHANGED_PASSWORD).statusCode(200);
	}

	@Test
	void expiredLinkRejected() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);
		String token = resetLinkFor(email);

		linkClock.expireResetLinks(email);

		check(token).statusCode(404);
		complete(token).statusCode(404);
		login(email, TestSession.NEW_PASSWORD).statusCode(200);
	}

	@Test
	void madeUpLinkRejected() {
		check("made-up-token").statusCode(404);
		complete("made-up-token").statusCode(404);
	}

	@Test
	void resetSignsOutOldSessions() {
		String email = TestSession.newEmail();
		String oldSession = TestSession.signUp(email);

		complete(resetLinkFor(email)).statusCode(204);

		given()
				.cookie("token", oldSession)
				.when().get("/api/authentication/me")
				.then().statusCode(401);
	}

	@Test
	void mismatchedPasswordsRejected() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);
		String token = resetLinkFor(email);

		complete(token, CHANGED_PASSWORD, "N3w!Passwordd").statusCode(400);

		check(token).statusCode(200);
		login(email, TestSession.NEW_PASSWORD).statusCode(200);
	}

	@Test
	void weakPasswordRejected() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);
		String token = resetLinkFor(email);

		complete(token, "weak", "weak").statusCode(400);

		check(token).statusCode(200);
	}

	@Test
	void codeAskedBeforeNewPassword() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String token = resetLinkFor(account.email());

		check(token)
				.statusCode(200)
				.body("twoFactorRequired", equalTo(true))
				.body("codeVerified", equalTo(false));
		complete(token).statusCode(403);
		login(account.email(), TestSession.NEW_PASSWORD).statusCode(200);
	}

	@Test
	void appCodeAllowsReset() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String token = resetLinkFor(account.email());

		submitCode(token, TwoFactorSession.codeFor(account.secret(), 1)).statusCode(204);

		check(token).body("codeVerified", equalTo(true));
		complete(token).statusCode(204);
	}

	@Test
	void recoveryCodeAllowsReset() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String token = resetLinkFor(account.email());

		submitCode(token, account.recoveryCodes().get(0)).statusCode(204);
		complete(token).statusCode(204);
	}

	@Test
	void wrongCodeRejected() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String token = resetLinkFor(account.email());

		submitCode(token, TwoFactorSession.wrongCodeFor(account.secret())).statusCode(400);

		check(token).body("codeVerified", equalTo(false));
		complete(token).statusCode(403);
	}

	@Test
	void tooManyWrongCodesLocks() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String token = resetLinkFor(account.email());
		String wrongCode = TwoFactorSession.wrongCodeFor(account.secret());

		for (int attempt = 1; attempt < TwoFactorService.MAX_FAILED_ATTEMPTS; attempt++) {
			submitCode(token, wrongCode).statusCode(400);
		}
		submitCode(token, wrongCode).statusCode(429);
		submitCode(token, TwoFactorSession.codeFor(account.secret(), 1)).statusCode(429);
		complete(token).statusCode(403);
	}

	@Test
	void twoFactorStaysOn() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String token = resetLinkFor(account.email());

		submitCode(token, account.recoveryCodes().get(0)).statusCode(204);
		complete(token).statusCode(204);

		login(account.email(), CHANGED_PASSWORD)
				.statusCode(200)
				.body("twoFactorRequired", equalTo(true));
	}

	@Test
	void codeStepNeedsTwoFactor() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);

		submitCode(resetLinkFor(email), "123456").statusCode(409);
	}
}
