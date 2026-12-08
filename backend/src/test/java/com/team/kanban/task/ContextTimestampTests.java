package com.team.kanban.task;

import com.team.kanban.board.Board;
import com.team.kanban.board.BoardRole;
import com.team.kanban.support.BoardTestData;
import com.team.kanban.user.User;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.response.ValidatableResponse;
import io.smallrye.jwt.build.Jwt;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.*;

@QuarkusTest
class ContextTimestampTests {

    @Inject BoardTestData data;

    Board board;
    User dev;

    @BeforeEach
    void setUp() {
        dev = data.user("Dev");
        board = data.board("Task board");
        data.member(board, dev, BoardRole.DEVELOPER);
    }

    private String tokenFor(User user) {
        return Jwt.issuer("kanban").subject(String.valueOf(user.userId)).groups("user").sign();
    }

    private static Map<String, Object> createBody(String title, String context, String aiTool, String type) {
        Map<String, Object> m = new HashMap<>();
        m.put("title", title);
        m.put("context", context);
        m.put("aiToolUsed", aiTool);
        m.put("type", type);
        return m;
    }

    private static Map<String, Object> updateBody(Task t, Map<String, Object> overrides) {
        Map<String, Object> m = new HashMap<>();
        m.put("title", t.title);
        m.put("status", t.status);
        m.put("description", t.description);
        m.put("context", t.context);
        m.put("aiToolUsed", t.aiToolUsed);
        m.put("type", t.type);
        m.put("assigneeId", t.assigneeId);
        m.put("version", t.version);
        m.putAll(overrides);
        return m;
    }

    private ValidatableResponse create(User as, Map<String, Object> body) {
        return given().cookie("token", tokenFor(as)).contentType(ContentType.JSON).body(body)
                .post("/api/boards/" + board.id + "/tasks").then();
    }

    private ValidatableResponse update(User as, Task t, Map<String, Object> body) {
        return given().cookie("token", tokenFor(as)).contentType(ContentType.JSON).body(body)
                .put("/api/boards/" + board.id + "/tasks/" + t.id).then();
    }

    private static LocalDateTime utcNow() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    private static void assertRecent(String timestamp, LocalDateTime before) {
        LocalDateTime ts = LocalDateTime.parse(timestamp);
        assertFalse(ts.isBefore(before.truncatedTo(ChronoUnit.SECONDS)), "timestamp too old: " + ts);
        assertFalse(ts.isAfter(utcNow().plusSeconds(1)), "timestamp in the future: " + ts);
    }

    private static final LocalDateTime OLD = LocalDateTime.of(2020, 1, 1, 12, 0, 0);

    // ---------- creating ----------

    @Test
    void creatingWithContextSetsTheTimestamp() {
        LocalDateTime before = utcNow();

        String ts = create(dev, createBody("T", "Used for the parser", null, null))
                .statusCode(201).body("aiContextUpdatedAt", notNullValue())
                .extract().path("aiContextUpdatedAt");

        assertRecent(ts, before);
    }

    @Test
    void creatingWithOnlyAnAiToolSetsTheTimestamp() {
        create(dev, createBody("T", null, "Claude", null))
                .statusCode(201).body("aiContextUpdatedAt", notNullValue());
    }

    @Test
    void creatingWithoutAiInfoLeavesTheTimestampNull() {
        create(dev, createBody("T", null, null, null))
                .statusCode(201).body("aiContextUpdatedAt", nullValue());
    }

    @Test
    void creatingWithBlankAiInfoLeavesTheTimestampNull() {
        create(dev, createBody("T", "   ", "", null))
                .statusCode(201).body("aiContextUpdatedAt", nullValue());
    }

    @Test
    void clientCannotSetTheTimestampOnCreate() {
        Map<String, Object> body = createBody("T", null, null, null);
        body.put("aiContextUpdatedAt", "2001-01-01T00:00:00");

        create(dev, body).statusCode(201).body("aiContextUpdatedAt", nullValue());
    }

    // ---------- updating ----------

    @Test
    void changingContextMovesTheTimestamp() {
        Task t = data.task(board, "T", "old context", null);
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);
        LocalDateTime before = utcNow();

        String ts = update(dev, t, updateBody(t, Map.of("context", "new context")))
                .statusCode(200).extract().path("aiContextUpdatedAt");

        assertRecent(ts, before);
        assertTrue(data.reloadTask(t.id).aiContextUpdatedAt.isAfter(OLD));
    }

    @Test
    void changingTheAiToolMovesTheTimestamp() {
        Task t = data.task(board, "T", "ctx", "Copilot");
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of("aiToolUsed", "Claude"))).statusCode(200);

        assertTrue(data.reloadTask(t.id).aiContextUpdatedAt.isAfter(OLD));
    }

    @Test
    void addingContextToATaskWithNoneSetsTheTimestamp() {
        Task t = data.task(board, "T", null, null);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of("context", "first context")))
                .statusCode(200).body("aiContextUpdatedAt", notNullValue());
    }

    @Test
    void editingOtherFieldsLeavesTheTimestampAlone() {
        Task t = data.task(board, "T", "ctx", "Claude");
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of("title", "Renamed", "status", "in-progress", "description", "notes")))
                .statusCode(200).body("title", equalTo("Renamed"));

        assertEquals(OLD, data.reloadTask(t.id).aiContextUpdatedAt);
    }

    @Test
    void resubmittingTheSameAiValuesLeavesTheTimestampAlone() {
        Task t = data.task(board, "T", "ctx", "Claude");
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of())).statusCode(200);

        assertEquals(OLD, data.reloadTask(t.id).aiContextUpdatedAt);
    }

    @Test
    void emptyStringAndNullCountAsTheSameValue() {
        Task t = data.task(board, "T", null, null);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of("context", "", "aiToolUsed", "")))
                .statusCode(200).body("aiContextUpdatedAt", nullValue());
    }

    @Test
    void clearingAllAiInfoClearsTheTimestamp() {
        Task t = data.task(board, "T", "ctx", "Claude");
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);

        Map<String, Object> clear = new HashMap<>();
        clear.put("context", null);
        clear.put("aiToolUsed", null);

        update(dev, t, updateBody(t, clear)).statusCode(200).body("aiContextUpdatedAt", nullValue());
        assertNull(data.reloadTask(t.id).aiContextUpdatedAt);
    }

    @Test
    void clearingOnlyOneFieldStillMovesTheTimestamp() {
        Task t = data.task(board, "T", "ctx", "Claude");
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);

        Map<String, Object> clearTool = new HashMap<>();
        clearTool.put("aiToolUsed", null);

        update(dev, t, updateBody(t, clearTool)).statusCode(200);

        assertTrue(data.reloadTask(t.id).aiContextUpdatedAt.isAfter(OLD));
    }

    @Test
    void clientCannotSetTheTimestampOnUpdate() {
        Task t = data.task(board, "T", "ctx", null);
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of("aiContextUpdatedAt", "2001-01-01T00:00:00"))).statusCode(200);

        assertEquals(OLD, data.reloadTask(t.id).aiContextUpdatedAt);
    }

    @Test
    void staleVersionIsRejectedAndTheTimestampIsUntouched() {
        Task t = data.task(board, "T", "ctx", null);
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of("context", "changed", "version", t.version + 5)))
                .statusCode(409);

        Task after = data.reloadTask(t.id);
        assertEquals(OLD, after.aiContextUpdatedAt);
        assertEquals("ctx", after.context);
    }

    @Test
    void guestCannotUpdateAndTheTimestampIsUntouched() {
        User guest = data.user("Guest");
        data.member(board, guest, BoardRole.GUEST);
        Task t = data.task(board, "T", "ctx", null);
        data.setAiContextUpdatedAt(t.id, OLD);
        t = data.reloadTask(t.id);

        update(guest, t, updateBody(t, Map.of("context", "sneaky"))).statusCode(403);

        assertEquals(OLD, data.reloadTask(t.id).aiContextUpdatedAt);
    }

    // ---------- reading ----------

    @Test
    void listingTasksIncludesTheTimestamp() {
        Task t = data.task(board, "T", "ctx", null);
        data.setAiContextUpdatedAt(t.id, OLD);

        given().cookie("token", tokenFor(dev))
                .get("/api/boards/" + board.id + "/tasks")
                .then().statusCode(200)
                .body("[0].aiContextUpdatedAt", equalTo("2020-01-01T12:00:00"));
    }

    @Test
    void guestsCanReadTheTimestamp() {
        User guest = data.user("Guest");
        data.member(board, guest, BoardRole.GUEST);
        Task t = data.task(board, "T", "ctx", null);
        data.setAiContextUpdatedAt(t.id, OLD);

        given().cookie("token", tokenFor(guest))
                .get("/api/boards/" + board.id + "/tasks")
                .then().statusCode(200)
                .body("[0].aiContextUpdatedAt", equalTo("2020-01-01T12:00:00"));
    }

    // ---------- task type (used by the bug/feature badge) ----------

    @Test
    void bugAndFeatureTypesAreStoredAndReturned() {
        create(dev, createBody("A", null, null, "bug")).statusCode(201).body("type", equalTo("bug"));
        create(dev, createBody("B", null, null, "feature")).statusCode(201).body("type", equalTo("feature"));
    }

    @Test
    void unknownTypeIsRejected() {
        create(dev, createBody("A", null, null, "chore")).statusCode(400);
    }

    @Test
    void typeIsOptional() {
        create(dev, createBody("A", null, null, null)).statusCode(201).body("type", nullValue());
    }

    @Test
    void updatingChangesTheType() {
        Task t = data.task(board, "T", null, null);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of("type", "bug"))).statusCode(200).body("type", equalTo("bug"));
    }

    @Test
    void updatingWithAnUnknownTypeIsRejected() {
        Task t = data.task(board, "T", null, null);
        t = data.reloadTask(t.id);

        update(dev, t, updateBody(t, Map.of("type", "chore"))).statusCode(400);
    }
}