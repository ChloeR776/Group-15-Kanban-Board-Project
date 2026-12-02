package com.team.kanban.task;

import com.team.kanban.support.BoardTestData;
import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static io.restassured.RestAssured.withArgs;
import static org.hamcrest.Matchers.*;

@QuarkusTest
class TaskResourceTest {

    private static final String TASKS = "/api/boards/1/tasks";
    private static final String MEMBERS = "/api/boards/1/members";
    private static final int OTHER_BOARD_TASK_ID = 3; // seeded on board 2

    @Inject
    BoardTestData boardTestData;

    @BeforeEach
    void resetData() {
        boardTestData.resetBoardOne();
    }

    // GET Tests

    @Test
    void listsOnlyTasksForBoard() {
        as(TestSession.ADMIN_EMAIL)
                .when().get(TASKS)
                .then()
                .statusCode(200)
                .body("id", hasItems(1, 2))
                .body("id", not(hasItem(OTHER_BOARD_TASK_ID)));
    }

    @Test
    void guestCanAccessTasks() {
        as(TestSession.GUEST_EMAIL)
                .when().get(TASKS)
                .then()
                .statusCode(200);
    }

    @Test
    void nonMemberCannotAccessTasks() {
        as(TestSession.ADMIN_EMAIL)
                .when().delete(MEMBERS + "/" + TestSession.GUEST_ID)
                .then()
                .statusCode(204);

        as(TestSession.GUEST_EMAIL)
                .when().get(TASKS)
                .then()
                .statusCode(404);
    }

    // POST Tests

    @Test
    void developerCanCreateTask() {
        as(TestSession.DEVELOPER_EMAIL)
                .body(Map.of("title", "New Task"))
                .when().post(TASKS)
                .then()
                .statusCode(201)
                .body("title", equalTo("New Task"))
                .body("id", notNullValue());
    }

    @Test
    void guestCannotCreateTask() {
        as(TestSession.GUEST_EMAIL)
                .body(Map.of("title", "New Task"))
                .when().post(TASKS)
                .then()
                .statusCode(403);
    }

    @Test
    void blankTitleIsRejected() {
        as(TestSession.DEVELOPER_EMAIL)
                .body(Map.of("title", ""))
                .when().post(TASKS)
                .then()
                .statusCode(400);
    }

    @Test
    void tooLongTitleIsRejected() {
        as(TestSession.DEVELOPER_EMAIL)
                .body(Map.of("title", "a".repeat(51)))
                .when().post(TASKS)
                .then()
                .statusCode(400);
    }

    @Test
    void newTaskStatusDefaultsToToDo() {
        as(TestSession.DEVELOPER_EMAIL)
                .body(Map.of("title", "New Task"))
                .when().post(TASKS)
                .then()
                .statusCode(201)
                .body("status", equalTo("to-do"));
    }

    @Test
    void assigningNonBoardMemberIsRejected() {
        as(TestSession.ADMIN_EMAIL)
                .when().delete(MEMBERS + "/" + TestSession.GUEST_ID)
                .then()
                .statusCode(204);

        as(TestSession.DEVELOPER_EMAIL)
                .body(Map.of("title", "New Task", "assigneeId", TestSession.GUEST_ID))
                .when().post(TASKS)
                .then()
                .statusCode(400);
    }

    @Test
    void taskWithSecretIsRejected() {
        String secret = "ghp_" + "a".repeat(36);

        as(TestSession.DEVELOPER_EMAIL)
                .body(Map.of("title", "Task with secret", "description", secret))
                .when().post(TASKS)
                .then()
                .statusCode(400)
                .body(not(containsString(secret)));
    }

    // PUT Tests

    @Test
    void developerCanUpdateTask() {
        CreatedTask task = createTask();

        as(TestSession.DEVELOPER_EMAIL)
                .body(updateBody("Updated title", task.version()))
                .when().put(TASKS + "/" + task.id())
                .then()
                .statusCode(200)
                .body("title", equalTo("Updated title"))
                .body("version", equalTo(task.version() + 1));
    }

    @Test
    void staleVersionIsRejected() {
        // Two users load the same task; the second save uses the outdated version
        CreatedTask task = createTask();

        as(TestSession.DEVELOPER_EMAIL)
                .body(updateBody("First save", task.version()))
                .when().put(TASKS + "/" + task.id())
                .then()
                .statusCode(200);

        as(TestSession.ADMIN_EMAIL)
                .body(updateBody("Second save", task.version()))
                .when().put(TASKS + "/" + task.id())
                .then()
                .statusCode(409);

        as(TestSession.DEVELOPER_EMAIL)
                .when().get(TASKS)
                .then()
                .body("find { it.id == %s }.title", withArgs(task.id()), equalTo("First save"));
    }

    @Test
    void taskOnOtherBoardCannotBeUpdated() {
        as(TestSession.DEVELOPER_EMAIL)
                .body(updateBody("Updated Task", 0))
                .when().put(TASKS + "/" + OTHER_BOARD_TASK_ID)
                .then()
                .statusCode(404);
    }


    // DELETE Tests

    @Test
    void developerCanDeleteTask() {
        CreatedTask task = createTask();

        as(TestSession.DEVELOPER_EMAIL)
                .when().delete(TASKS + "/" + task.id())
                .then()
                .statusCode(204);

        as(TestSession.DEVELOPER_EMAIL)
                .when().get(TASKS)
                .then()
                .body("id", not(hasItem(task.id())));
    }

    @Test
    void deletingMissingTaskIsNotFound() {
        CreatedTask task = createTask();

        as(TestSession.DEVELOPER_EMAIL)
                .when().delete(TASKS + "/" + task.id())
                .then()
                .statusCode(204);

        as(TestSession.DEVELOPER_EMAIL)
                .when().delete(TASKS + "/" + task.id())
                .then()
                .statusCode(404);
    }


    private CreatedTask createTask() {
        Response response = as(TestSession.DEVELOPER_EMAIL)
                .body(Map.of("title", "New task"))
                .when().post(TASKS)
                .then()
                .statusCode(201)
                .extract().response();
        return new CreatedTask(response.path("id"), response.path("version"));
    }

    private Map<String, Object> updateBody(String title, int version) {
        return Map.of("title", title, "status", "to-do", "version", version);
    }

    private RequestSpecification as(String email) {
        return given()
                .cookie("token", TestSession.loginAs(email))
                .contentType(ContentType.JSON);
    }

    private record CreatedTask(int id, int version) {
    }
}