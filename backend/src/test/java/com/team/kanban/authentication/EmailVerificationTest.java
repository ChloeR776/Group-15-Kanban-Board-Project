package com.team.kanban.authentication;

import com.team.kanban.support.LinkClock;
import com.team.kanban.support.MailLinks;
import com.team.kanban.support.TestSession;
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
class EmailVerificationTest {

	private static final String VERIFICATION_PATH = "/api/authentication/email-verification";

	@Inject
	MockMailbox mailbox;

	@Inject
	LinkClock linkClock;

	private static ValidatableResponse confirm(String token) {
		return given()
				.contentType(ContentType.JSON)
				.body(Map.of("token", token))
				.when().post(VERIFICATION_PATH + "/confirm")
				.then();
	}

	private static ValidatableResponse resend(String session) {
		return given()
				.cookie("token", session)
				.when().post(VERIFICATION_PATH)
				.then();
	}

	private static ValidatableResponse me(String session) {
		return given()
				.cookie("token", session)
				.when().get("/api/authentication/me")
				.then();
	}

	private String verificationLinkFor(String email) {
		return MailLinks.latestToken(mailbox, email, "verify-email");
	}

	@Test
	void signUpSendsEmail() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);

		assertEquals(1, MailLinks.count(mailbox, email, "verify-email"));
	}

	@Test
	void linkVerifiesEmail() {
		String email = TestSession.newEmail();
		String session = TestSession.signUp(email);

		confirm(verificationLinkFor(email)).statusCode(204);

		me(session).body("emailVerified", equalTo(true));
	}

	@Test
	void usedLinkRejected() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);
		String token = verificationLinkFor(email);

		confirm(token).statusCode(204);
		confirm(token).statusCode(404);
	}

	@Test
	void expiredLinkRejected() {
		String email = TestSession.newEmail();
		String session = TestSession.signUp(email);
		String token = verificationLinkFor(email);

		linkClock.expireVerificationLinks(email);

		confirm(token).statusCode(404);
		me(session).body("emailVerified", equalTo(false));
	}

	@Test
	void madeUpLinkRejected() {
		confirm("made-up-token").statusCode(404);
	}

	@Test
	void resendNeedsSignIn() {
		given()
				.when().post(VERIFICATION_PATH)
				.then().statusCode(401);
	}

	@Test
	void resendWaitsAMinute() {
		String email = TestSession.newEmail();

		resend(TestSession.signUp(email)).statusCode(429);
		assertEquals(1, MailLinks.count(mailbox, email, "verify-email"));
	}

	@Test
	void resendReplacesOldLink() {
		String email = TestSession.newEmail();
		String session = TestSession.signUp(email);
		String oldToken = verificationLinkFor(email);

		linkClock.backdateVerificationEmails(email);
		resend(session).statusCode(202);
		String newToken = verificationLinkFor(email);

		confirm(oldToken).statusCode(404);
		confirm(newToken).statusCode(204);
		me(session).body("emailVerified", equalTo(true));
	}

	@Test
	void resendWhenVerifiedConflicts() {
		String email = TestSession.newEmail();
		String session = TestSession.signUp(email);

		confirm(verificationLinkFor(email)).statusCode(204);

		resend(session).statusCode(409);
	}
}
