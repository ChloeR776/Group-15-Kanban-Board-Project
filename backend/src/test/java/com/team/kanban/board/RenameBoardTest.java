package com.team.kanban.board;

import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;

// Tests for PATCH /api/boards/{id} (renaming a board)
@QuarkusTest
class RenameBoardTest {

	// Sends a rename request as the given user and checks the status code
	private static void renameAs(String email, int boardId, Map<String, Object> body, int expectedStatus) {
		given()
				.cookie("token", TestSession.loginAs(email))
				.contentType(ContentType.JSON)
				.body(body)
				.when().patch("/api/boards/" + boardId)
				.then().statusCode(expectedStatus);
	}

	// Checks the name the backend has saved for the board
	private static void assertBoardName(int boardId, String expectedName) {
		given()
				.cookie("token", TestSession.loginAs(TestSession.OWNER_EMAIL))
				.when().get("/api/boards/" + boardId)
				.then().statusCode(200)
				.body("name", equalTo(expectedName));
	}

	// Owners and Admins can rename, and the name is trimmed before saving
	@Test
	void ownerAndAdminCanRenameBoard() {
		int boardId = DeleteBoardTest.createBoardWithMembers();

		renameAs(TestSession.OWNER_EMAIL, boardId, Map.of("name", "  Owner Name  "), 200);
		assertBoardName(boardId, "Owner Name");

		renameAs(TestSession.ADMIN_EMAIL, boardId, Map.of("name", "Admin Name"), 200);
		assertBoardName(boardId, "Admin Name");
	}

	// Guests are refused, non-members and unknown boards get "not found", logged-out users get 401
	@Test
	void othersCannotRenameBoard() {
		int boardId = DeleteBoardTest.createBoardWithMembers();

		renameAs(TestSession.GUEST_EMAIL, boardId, Map.of("name", "Guest Name"), 403);
		renameAs(TestSession.DEVELOPER_EMAIL, boardId, Map.of("name", "Outsider Name"), 404);
		renameAs(TestSession.OWNER_EMAIL, 999999, Map.of("name", "Missing Board"), 404);
		given()
				.contentType(ContentType.JSON)
				.body(Map.of("name", "Anonymous Name"))
				.when().patch("/api/boards/" + boardId)
				.then().statusCode(401);
	}

	// Blank, missing and too-long names are refused
	@Test
	void invalidNamesAreRejected() {
		int boardId = DeleteBoardTest.createBoardWithMembers();

		renameAs(TestSession.OWNER_EMAIL, boardId, Map.of("name", "   "), 400);
		renameAs(TestSession.OWNER_EMAIL, boardId, Map.of(), 400);
		renameAs(TestSession.OWNER_EMAIL, boardId, Map.of("name", "a".repeat(BoardResource.MAXIMUM_NAME_LENGTH + 1)), 400);
	}
}
