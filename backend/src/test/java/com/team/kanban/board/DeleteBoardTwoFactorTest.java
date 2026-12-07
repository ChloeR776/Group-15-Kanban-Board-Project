package com.team.kanban.board;

import com.team.kanban.support.TwoFactorSession;
import com.team.kanban.support.TwoFactorSession.EnabledAccount;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.specification.RequestSpecification;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;

// Tests for the 2FA code check when an Owner with 2FA turned on deletes a board
@QuarkusTest
class DeleteBoardTwoFactorTest {

	private EnabledAccount owner;
	private int boardId;

	// Each test gets a new Owner with 2FA on and a board of their own
	@BeforeEach
	void createOwnerAndBoard() {
		owner = TwoFactorSession.newAccountWithTwoFactor();
		boardId = signedIn()
				.body(Map.of("name", "2FA Delete Board"))
				.when().post("/api/boards")
				.then().statusCode(201)
				.extract().path("id");
	}

	private RequestSpecification signedIn() {
		return given().cookie("token", owner.token()).contentType(ContentType.JSON);
	}

	// Checks whether the board can still be opened, to see if it was deleted
	private void boardStatusIs(int expectedStatus) {
		signedIn().when().get("/api/boards/" + boardId).then().statusCode(expectedStatus);
	}

	// The next code from the app (the current one was already used to turn 2FA on)
	@Test
	void correctCodeDeletesBoard() {
		signedIn()
				.body(Map.of("code", TwoFactorSession.codeFor(owner.secret(), 1)))
				.when().delete("/api/boards/" + boardId)
				.then().statusCode(204);

		boardStatusIs(404);
	}

	@Test
	void wrongCodeIsRejectedAndBoardStays() {
		signedIn()
				.body(Map.of("code", TwoFactorSession.wrongCodeFor(owner.secret())))
				.when().delete("/api/boards/" + boardId)
				.then().statusCode(400)
				.body("message", containsString("code isn't right"));

		boardStatusIs(200);
	}

	@Test
	void missingCodeIsRejectedAndBoardStays() {
		signedIn()
				.when().delete("/api/boards/" + boardId)
				.then().statusCode(400)
				.body("message", containsString("Enter the code"));

		boardStatusIs(200);
	}

	// A backup code works too, the same as when signing in
	@Test
	void backupCodeDeletesBoard() {
		signedIn()
				.body(Map.of("code", owner.recoveryCodes().get(0)))
				.when().delete("/api/boards/" + boardId)
				.then().statusCode(204);

		boardStatusIs(404);
	}
}
