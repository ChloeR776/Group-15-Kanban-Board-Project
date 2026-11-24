package com.team.kanban.board;

import com.team.kanban.support.BoardTestData;
import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.specification.RequestSpecification;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;

@QuarkusTest
class BoardMemberResourceTest {

	private static final String MEMBERS = "/api/boards/1/members";

	@Inject
	BoardTestData boardTestData;

	@BeforeEach
	void resetData() {
		boardTestData.resetBoardOne();
	}

	@Test
	void guestCanListMembers() {
		as(TestSession.GUEST_EMAIL)
				.when().get(MEMBERS)
				.then()
				.statusCode(200)
				.body("$", hasSize(4))
				.body("[0].role", equalTo("OWNER"));
	}

	@Test
	void guestCannotChangeRoles() {
		as(TestSession.GUEST_EMAIL)
				.body(Map.of("role", "GUEST"))
				.when().patch(MEMBERS + "/" + TestSession.DEVELOPER_ID)
				.then().statusCode(403);
	}

	@Test
	void adminCanDemoteDeveloper() {
		as(TestSession.ADMIN_EMAIL)
				.body(Map.of("role", "GUEST"))
				.when().patch(MEMBERS + "/" + TestSession.DEVELOPER_ID)
				.then()
				.statusCode(200)
				.body("role", equalTo("GUEST"));
	}

	@Test
	void adminCannotPromoteToAdmin() {
		as(TestSession.ADMIN_EMAIL)
				.body(Map.of("role", "ADMIN"))
				.when().patch(MEMBERS + "/" + TestSession.GUEST_ID)
				.then().statusCode(403);
	}

	@Test
	void cannotChangeOwnRole() {
		as(TestSession.ADMIN_EMAIL)
				.body(Map.of("role", "GUEST"))
				.when().patch(MEMBERS + "/" + TestSession.ADMIN_ID)
				.then().statusCode(400);
	}

	@Test
	void ownerRoleNeedsTransfer() {
		as(TestSession.OWNER_EMAIL)
				.body(Map.of("role", "OWNER"))
				.when().patch(MEMBERS + "/" + TestSession.ADMIN_ID)
				.then().statusCode(400);
	}

	@Test
	void adminAddsMemberByEmail() {
		as(TestSession.ADMIN_EMAIL)
				.when().delete(MEMBERS + "/" + TestSession.GUEST_ID)
				.then().statusCode(204);

		as(TestSession.ADMIN_EMAIL)
				.body(Map.of("email", TestSession.GUEST_EMAIL))
				.when().post(MEMBERS)
				.then()
				.statusCode(201)
				.body("role", equalTo("GUEST"));
	}

	@Test
	void addingExistingMemberConflicts() {
		as(TestSession.ADMIN_EMAIL)
				.body(Map.of("email", TestSession.GUEST_EMAIL))
				.when().post(MEMBERS)
				.then().statusCode(409);
	}

	@Test
	void addingUnknownEmailNotFound() {
		as(TestSession.ADMIN_EMAIL)
				.body(Map.of("email", "nobody@test.com"))
				.when().post(MEMBERS)
				.then().statusCode(404);
	}

	@Test
	void adminCannotRemoveOwner() {
		as(TestSession.ADMIN_EMAIL)
				.when().delete(MEMBERS + "/" + TestSession.OWNER_ID)
				.then().statusCode(403);
	}

	@Test
	void memberCanLeaveBoard() {
		as(TestSession.DEVELOPER_EMAIL)
				.when().delete(MEMBERS + "/" + TestSession.DEVELOPER_ID)
				.then().statusCode(204);
	}

	@Test
	void ownerCannotLeaveBoard() {
		as(TestSession.OWNER_EMAIL)
				.when().delete(MEMBERS + "/" + TestSession.OWNER_ID)
				.then().statusCode(400);
	}

	@Test
	void ownerTransfersOwnership() {
		as(TestSession.OWNER_EMAIL)
				.body(Map.of("userId", TestSession.ADMIN_ID))
				.when().post(MEMBERS + "/transfer-ownership")
				.then()
				.statusCode(200)
				.body("find { it.userId == 2 }.role", equalTo("OWNER"))
				.body("find { it.userId == 1 }.role", equalTo("ADMIN"));
	}

	@Test
	void adminCannotTransferOwnership() {
		as(TestSession.ADMIN_EMAIL)
				.body(Map.of("userId", TestSession.DEVELOPER_ID))
				.when().post(MEMBERS + "/transfer-ownership")
				.then().statusCode(403);
	}

	private RequestSpecification as(String email) {
		return given()
				.cookie("token", TestSession.loginAs(email))
				.contentType(ContentType.JSON);
	}
}
