package com.team.kanban.board;

import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;

// Runs with email verification switched on (it is off by default in this project)
@QuarkusTest
@TestProfile(BoardVerifiedEmailTest.RequireVerifiedEmail.class)
class BoardVerifiedEmailTest {

	// Turns email verification on for this test class only
	public static class RequireVerifiedEmail implements QuarkusTestProfile {
		@Override
		public Map<String, String> getConfigOverrides() {
			return Map.of("kanban.email-verification.required", "true");
		}
	}

	// Users who have not verified their email cannot create boards
	@Test
	void unverifiedUserCannotCreateBoard() {
		given()
				.cookie("token", TestSession.signUp(TestSession.newEmail()))
				.contentType(ContentType.JSON)
				.body(Map.of("name", "Unverified Board"))
				.when().post("/api/boards")
				.then().statusCode(403);
	}

	// Users who have not verified their email cannot delete boards
	@Test
	void unverifiedUserCannotDeleteBoard() {
		given()
				.cookie("token", TestSession.signUp(TestSession.newEmail()))
				.when().delete("/api/boards/1")
				.then().statusCode(403);
	}

	// Users who have not verified their email cannot rename boards
	@Test
	void unverifiedUserCannotRenameBoard() {
		given()
				.cookie("token", TestSession.signUp(TestSession.newEmail()))
				.contentType(ContentType.JSON)
				.body(Map.of("name", "Unverified Name"))
				.when().patch("/api/boards/1")
				.then().statusCode(403);
	}
}
