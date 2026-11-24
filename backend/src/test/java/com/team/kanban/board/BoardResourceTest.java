package com.team.kanban.board;

import com.team.kanban.support.BoardTestData;
import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasItems;

@QuarkusTest
class BoardResourceTest {

	@Inject
	BoardTestData boardTestData;

	@BeforeEach
	void resetData() {
		boardTestData.resetBoardOne();
	}

	@Test
	void listsOnlyMyBoards() {
		given()
				.cookie("token", TestSession.loginAs(TestSession.GUEST_EMAIL))
				.when().get("/api/boards")
				.then()
				.statusCode(200)
				.body("name", hasItems("Test Board", "Test Board 2"))
				.body("find { it.id == 1 }.role", equalTo("GUEST"))
				.body("find { it.id == 2 }.role", equalTo("OWNER"));
	}

	@Test
	void boardsNeedLogin() {
		given()
				.when().get("/api/boards")
				.then().statusCode(401);
	}

	@Test
	void memberCanViewBoard() {
		given()
				.cookie("token", TestSession.loginAs(TestSession.ADMIN_EMAIL))
				.when().get("/api/boards/1")
				.then()
				.statusCode(200)
				.body("name", equalTo("Test Board"))
				.body("role", equalTo("ADMIN"));
	}

	@Test
	void unknownBoardIsNotFound() {
		given()
				.cookie("token", TestSession.loginAs(TestSession.ADMIN_EMAIL))
				.when().get("/api/boards/999")
				.then().statusCode(404);
	}

	@Test
	void nonMemberGetsNotFound() {
		String adminToken = TestSession.loginAs(TestSession.ADMIN_EMAIL);
		given()
				.cookie("token", adminToken)
				.when().delete("/api/boards/1/members/" + TestSession.GUEST_ID)
				.then().statusCode(204);

		given()
				.cookie("token", TestSession.loginAs(TestSession.GUEST_EMAIL))
				.when().get("/api/boards/1")
				.then().statusCode(404);
	}
}
