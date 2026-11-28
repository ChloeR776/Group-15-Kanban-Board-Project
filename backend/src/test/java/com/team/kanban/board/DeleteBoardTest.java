package com.team.kanban.board;

import com.team.kanban.support.TestSession;
import io.quarkus.narayana.jta.QuarkusTransaction;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;

// Tests for DELETE /api/boards/{id} (deleting a board)
@QuarkusTest
class DeleteBoardTest {

	@Inject
	EntityManager entityManager;

	// Creates a board owned by the Test user, with the Admin and Guest users as members (also used by RenameBoardTest)
	static int createBoardWithMembers() {
		String ownerToken = TestSession.loginAs(TestSession.OWNER_EMAIL);
		int boardId = given()
				.cookie("token", ownerToken)
				.contentType(ContentType.JSON)
				.body(Map.of("name", "Delete Test Board"))
				.when().post("/api/boards")
				.then().statusCode(201)
				.extract().path("id");

		for (String email : new String[] {TestSession.ADMIN_EMAIL, TestSession.GUEST_EMAIL}) {
			given().cookie("token", ownerToken).contentType(ContentType.JSON)
					.body(Map.of("email", email))
					.when().post("/api/boards/" + boardId + "/members")
					.then().statusCode(201);
		}
		given().cookie("token", ownerToken).contentType(ContentType.JSON)
				.body(Map.of("role", "ADMIN"))
				.when().patch("/api/boards/" + boardId + "/members/" + TestSession.ADMIN_ID)
				.then().statusCode(200);
		return boardId;
	}

	// Sends a delete request as the given user and checks the status code
	private static void deleteBoardAs(String email, int boardId, int expectedStatus) {
		given()
				.cookie("token", TestSession.loginAs(email))
				.when().delete("/api/boards/" + boardId)
				.then().statusCode(expectedStatus);
	}

	// Counts rows in a table that belong to the board
	private long countRows(String table, String boardColumn, int boardId) {
		return QuarkusTransaction.requiringNew().call(() -> ((Number) entityManager
				.createNativeQuery("SELECT COUNT(*) FROM " + table + " WHERE " + boardColumn + " = :boardId")
				.setParameter("boardId", boardId)
				.getSingleResult()).longValue());
	}

	// The Owner deletes the board, and its tasks and members go with it
	@Test
	void ownerDeletesBoardWithItsTasksAndMembers() {
		int boardId = createBoardWithMembers();
		QuarkusTransaction.requiringNew().run(() -> entityManager
				.createNativeQuery("INSERT INTO Task (taskName, assignedBoard) VALUES ('Cleanup check', :boardId)")
				.setParameter("boardId", boardId)
				.executeUpdate());

		deleteBoardAs(TestSession.OWNER_EMAIL, boardId, 204);

		assertEquals(0, countRows("Board", "boardId", boardId));
		assertEquals(0, countRows("Board_Users", "boardId", boardId));
		assertEquals(0, countRows("Task", "assignedBoard", boardId));
	}

	// Admins and Guests are refused, and the board stays
	@Test
	void nonOwnersCannotDeleteBoard() {
		int boardId = createBoardWithMembers();

		deleteBoardAs(TestSession.ADMIN_EMAIL, boardId, 403);
		deleteBoardAs(TestSession.GUEST_EMAIL, boardId, 403);

		assertEquals(1, countRows("Board", "boardId", boardId));
	}

	// Non-members and unknown board ids both get "not found"
	@Test
	void nonMemberAndUnknownBoardGetNotFound() {
		int boardId = createBoardWithMembers();

		deleteBoardAs(TestSession.DEVELOPER_EMAIL, boardId, 404);
		deleteBoardAs(TestSession.OWNER_EMAIL, 999999, 404);
	}

	// Logged-out users cannot delete boards
	@Test
	void deletingBoardNeedsLogin() {
		given()
				.when().delete("/api/boards/1")
				.then().statusCode(401);
	}
}
