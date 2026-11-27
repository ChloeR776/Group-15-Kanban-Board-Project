package com.team.kanban.authentication;

import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
class SignUpTest {

	private void signUpExpecting(String email, String password, String confirmPassword, int status) {
		given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", email, "password", password, "confirmPassword", confirmPassword))
				.when().post("/api/authentication/sign-up")
				.then().statusCode(status);
	}

	@Test
	void signUpCreatesUnverifiedAccount() {
		String email = TestSession.newEmail();

		given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", email, "password", TestSession.NEW_PASSWORD, "confirmPassword", TestSession.NEW_PASSWORD))
				.when().post("/api/authentication/sign-up")
				.then()
				.statusCode(201)
				.cookie("token", notNullValue())
				.body("email", equalTo(email))
				.body("username", equalTo(email))
				.body("emailVerified", equalTo(false));
	}

	@Test
	void newAccountCanLogIn() {
		String email = TestSession.newEmail();
		TestSession.signUp(email);

		given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", email, "password", TestSession.NEW_PASSWORD))
				.when().post("/api/authentication/login")
				.then().statusCode(200);
	}

	@Test
	void newAccountHasNoBoards() {
		given()
				.cookie("token", TestSession.signUp(TestSession.newEmail()))
				.when().get("/api/boards")
				.then()
				.statusCode(200)
				.body("$", empty());
	}

	@Test
	void emailIsStoredLowercase() {
		String email = TestSession.newEmail();
		TestSession.signUp(email.toUpperCase());
		signUpExpecting(email, TestSession.NEW_PASSWORD, TestSession.NEW_PASSWORD, 409);
	}

	@Test
	void takenEmailConflicts() {
		signUpExpecting(TestSession.ADMIN_EMAIL, TestSession.NEW_PASSWORD, TestSession.NEW_PASSWORD, 409);
	}

	@Test
	void weakPasswordRejected() {
		signUpExpecting(TestSession.newEmail(), "password", "password", 400);
	}

	@Test
	void mismatchedPasswordsRejected() {
		signUpExpecting(TestSession.newEmail(), TestSession.NEW_PASSWORD, "Different1!", 400);
	}

	@Test
	void invalidEmailRejected() {
		signUpExpecting("not-an-email", TestSession.NEW_PASSWORD, TestSession.NEW_PASSWORD, 400);
	}

	@Test
	void unverifiedEmailAllowedByDefault() {
		given()
				.cookie("token", TestSession.signUp(TestSession.newEmail()))
				.contentType(ContentType.JSON)
				.body(Map.of("email", TestSession.GUEST_EMAIL))
				.when().post("/api/boards/1/members")
				.then().statusCode(404);
	}
}
