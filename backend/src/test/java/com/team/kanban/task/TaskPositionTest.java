package com.team.kanban.task;

import com.team.kanban.board.Board;
import com.team.kanban.board.BoardRole;
import com.team.kanban.support.BoardTestData;
import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.response.ValidatableResponse;
import io.restassured.specification.RequestSpecification;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static io.restassured.RestAssured.given;
import static io.restassured.RestAssured.withArgs;
import static org.hamcrest.MatcherAssert.assertThat;
import static org.hamcrest.Matchers.equalTo;

@QuarkusTest
class TaskPositionTest {

	@Inject
	BoardTestData boardTestData;

	private String tasks;

	@BeforeEach
	void freshBoard() {
		Board board = boardTestData.board("Positions");
		boardTestData.member(board, TestSession.DEVELOPER_ID, BoardRole.DEVELOPER);
		boardTestData.member(board, TestSession.GUEST_ID, BoardRole.GUEST);
		tasks = "/api/boards/" + board.id + "/tasks";
	}

	@Test
	void newTasksGoToBottomOfColumn() {
		int first = create("First", "to-do");
		int second = create("Second", "to-do");
		int third = create("Third", "to-do");

		assertColumn("to-do", first, second, third);
	}

	@Test
	void taskMovesBeforeAnotherInSameColumn() {
		int first = create("First", "to-do");
		int second = create("Second", "to-do");
		int third = create("Third", "to-do");

		move(third, "to-do", first).statusCode(200);

		assertColumn("to-do", third, first, second);
	}

	@Test
	void taskMovesToEndOfAnotherColumn() {
		int moving = create("Moving", "to-do");
		int reviewing = create("Reviewing", "review");

		move(moving, "review", null)
				.statusCode(200)
				.body("find { it.id == %s }.status", withArgs(moving), equalTo("review"));

		assertColumn("review", reviewing, moving);
		assertColumn("to-do");
	}

	@Test
	void movingToAnotherColumnChangesVersion() {
		int moving = create("Moving", "to-do");

		move(moving, "done", null)
				.statusCode(200)
				.body("find { it.id == %s }.version", withArgs(moving), equalTo(1));
	}

	@Test
	void reorderingKeepsVersion() {
		int first = create("First", "to-do");
		int second = create("Second", "to-do");

		move(second, "to-do", first)
				.statusCode(200)
				.body("find { it.id == %s }.version", withArgs(first), equalTo(0))
				.body("find { it.id == %s }.version", withArgs(second), equalTo(0));
	}

	@Test
	void editingStatusSendsTaskToBottomOfNewColumn() {
		int reviewing = create("Reviewing", "review");
		int editing = create("Editing", "to-do");

		as(TestSession.DEVELOPER_EMAIL)
				.body(Map.of("title", "Editing", "status", "review", "version", 0))
				.when().put(tasks + "/" + editing)
				.then()
				.statusCode(200);

		assertColumn("review", reviewing, editing);
	}

	@Test
	void placingBeforeTaskInOtherColumnIsRejected() {
		int moving = create("Moving", "to-do");
		int elsewhere = create("Elsewhere", "done");

		move(moving, "review", elsewhere).statusCode(400);
	}

	@Test
	void invalidStatusIsRejected() {
		int moving = create("Moving", "to-do");

		move(moving, "archived", null).statusCode(400);
	}

	@Test
	void guestCannotMoveTask() {
		int moving = create("Moving", "to-do");

		given()
				.cookie("token", TestSession.loginAs(TestSession.GUEST_EMAIL))
				.contentType(ContentType.JSON)
				.body(Map.of("status", "done"))
				.when().put(tasks + "/" + moving + "/position")
				.then()
				.statusCode(403);
	}

	private int create(String title, String status) {
		return as(TestSession.DEVELOPER_EMAIL)
				.body(Map.of("title", title, "status", status))
				.when().post(tasks)
				.then()
				.statusCode(201)
				.extract().path("id");
	}

	private ValidatableResponse move(int taskId, String status, Integer beforeTaskId) {
		Map<String, Object> body = new HashMap<>();
		body.put("status", status);
		body.put("beforeTaskId", beforeTaskId);
		return as(TestSession.DEVELOPER_EMAIL)
				.body(body)
				.when().put(tasks + "/" + taskId + "/position")
				.then();
	}

	private void assertColumn(String status, Integer... expectedOrder) {
		List<Integer> ids = as(TestSession.DEVELOPER_EMAIL)
				.when().get(tasks)
				.then()
				.statusCode(200)
				.extract().jsonPath().getList("findAll { it.status == '" + status + "' }.id", Integer.class);
		assertThat(ids, equalTo(List.of(expectedOrder)));
	}

	private RequestSpecification as(String email) {
		return given()
				.cookie("token", TestSession.loginAs(email))
				.contentType(ContentType.JSON);
	}
}
