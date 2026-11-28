package com.team.kanban.board;

import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;

// Tests for POST /api/boards (creating a board)
@QuarkusTest
class CreateBoardTest {

	// Sends a create request as the given user and checks the status code
	private static void createBoard(String token, Map<String, Object> body, int expectedStatus) {
		given()
				.cookie("token", token)
				.contentType(ContentType.JSON)
				.body(body)
				.when().post("/api/boards")
				.then().statusCode(expectedStatus);
	}

	// The creator becomes Owner, the name is trimmed and the board shows in their list
	@Test
	void creatorBecomesOwnerOfNewBoard() {
		String token = TestSession.loginAs(TestSession.GUEST_EMAIL);
		createBoard(token, Map.of("name", "  Sprint Planning  "), 201);

		given()
				.cookie("token", token)
				.when().get("/api/boards")
				.then()
				.statusCode(200)
				.body("find { it.name == 'Sprint Planning' }.role", equalTo("OWNER"));
	}

	// Blank, missing and too-long names are all refused
	@Test
	void invalidNamesAreRejected() {
		String token = TestSession.loginAs(TestSession.OWNER_EMAIL);
		createBoard(token, Map.of("name", "   "), 400);
		createBoard(token, Map.of(), 400);
		createBoard(token, Map.of("name", "a".repeat(BoardResource.MAXIMUM_NAME_LENGTH + 1)), 400);
	}

	// Logged-out users cannot create boards
	@Test
	void creatingBoardNeedsLogin() {
		given()
				.contentType(ContentType.JSON)
				.body(Map.of("name", "Anonymous Board"))
				.when().post("/api/boards")
				.then().statusCode(401);
	}
}
