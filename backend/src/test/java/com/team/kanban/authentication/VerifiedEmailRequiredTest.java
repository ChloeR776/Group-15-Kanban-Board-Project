package com.team.kanban.authentication;

import com.team.kanban.support.MailLinks;
import com.team.kanban.support.TestSession;
import io.quarkus.mailer.MockMailbox;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;

@QuarkusTest
@TestProfile(VerifiedEmailRequiredTest.RequireVerifiedEmail.class)
class VerifiedEmailRequiredTest {

	public static class RequireVerifiedEmail implements QuarkusTestProfile {
		@Override
		public Map<String, String> getConfigOverrides() {
			return Map.of("kanban.email-verification.required", "true");
		}
	}

	@Inject
	MockMailbox mailbox;

	@Test
	void verifyingUnlocksBoards() {
		String email = TestSession.newEmail();
		String session = TestSession.signUp(email);

		given()
				.contentType(ContentType.JSON)
				.body(Map.of("token", MailLinks.latestToken(mailbox, email, "verify-email")))
				.when().post("/api/authentication/email-verification/confirm")
				.then().statusCode(204);

		given()
				.cookie("token", session)
				.contentType(ContentType.JSON)
				.body(Map.of("name", "Verified Board"))
				.when().post("/api/boards")
				.then().statusCode(201);
	}

	@Test
	void unverifiedUserBlocked() {
		given()
				.cookie("token", TestSession.signUp(TestSession.newEmail()))
				.contentType(ContentType.JSON)
				.body(Map.of("email", TestSession.GUEST_EMAIL))
				.when().post("/api/boards/1/members")
				.then().statusCode(403);
	}

	@Test
	void verifiedUserAllowed() {
		given()
				.cookie("token", TestSession.loginAs(TestSession.ADMIN_EMAIL))
				.contentType(ContentType.JSON)
				.body(Map.of("role", "DEVELOPER"))
				.when().patch("/api/boards/1/members/" + TestSession.DEVELOPER_ID)
				.then().statusCode(200);
	}
}
