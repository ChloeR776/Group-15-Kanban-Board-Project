package com.team.kanban.board;

import com.team.kanban.support.BoardTestData;
import com.team.kanban.user.User;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.response.ValidatableResponse;
import io.smallrye.jwt.build.Jwt;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.nullValue;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

@QuarkusTest
class BoardLinksResourceTest {

    @Inject BoardTestData data;

    Board board;
    User owner;

    @BeforeEach
    void setUp() {
        owner = data.user("Owner");
        board = data.board("Links board");
        data.member(board, owner, BoardRole.OWNER);
    }

    // Matches what login issues: subject = user id, group "user".
    private String tokenFor(User user) {
        return Jwt.issuer("kanban")
                .subject(String.valueOf(user.userId))
                .groups("user")
                .sign();
    }

    private static Map<String, String> links(String presentation, String demo, String report, String documentation) {
        Map<String, String> m = new HashMap<>();   // HashMap, because Map.of rejects nulls
        m.put("presentationLink", presentation);
        m.put("demoLink", demo);
        m.put("reportLink", report);
        m.put("documentationLink", documentation);
        return m;
    }

    private ValidatableResponse putLinks(User as, long boardId, Map<String, String> body) {
        return given()
                .cookie("token", tokenFor(as))
                .contentType(ContentType.JSON)
                .body(body)
                .put("/api/boards/" + boardId + "/links")
                .then();
    }

    // ---------- permissions ----------

    @Test
    void ownerCanSaveLinks() {
        putLinks(owner, board.id, links("https://slides.test/deck", "https://demo.test/app", null, null))
                .statusCode(200)
                .body("presentationLink", equalTo("https://slides.test/deck"))
                .body("demoLink", equalTo("https://demo.test/app"))
                .body("reportLink", nullValue())
                .body("role", equalTo("OWNER"));

        Board saved = data.reloadBoard(board.id);
        assertEquals("https://slides.test/deck", saved.presentationLink);
        assertEquals("https://demo.test/app", saved.demoLink);
        assertNull(saved.reportLink);
    }

    @Test
    void adminCanSaveLinks() {
        User admin = data.user("Admin");
        data.member(board, admin, BoardRole.ADMIN);

        putLinks(admin, board.id, links(null, null, "https://docs.test/report", null))
                .statusCode(200)
                .body("reportLink", equalTo("https://docs.test/report"));
    }

    @Test
    void developerCannotSaveLinks() {
        User dev = data.user("Dev");
        data.member(board, dev, BoardRole.DEVELOPER);

        putLinks(dev, board.id, links("https://slides.test/deck", null, null, null)).statusCode(403);

        assertNull(data.reloadBoard(board.id).presentationLink);
    }

    @Test
    void guestCannotSaveLinks() {
        User guest = data.user("Guest");
        data.member(board, guest, BoardRole.GUEST);

        putLinks(guest, board.id, links("https://slides.test/deck", null, null, null)).statusCode(403);
    }

    @Test
    void nonMemberIsRejected() {
        User stranger = data.user("Stranger");

        putLinks(stranger, board.id, links("https://slides.test/deck", null, null, null)).statusCode(404);

        assertNull(data.reloadBoard(board.id).presentationLink);
    }

    @Test
    void unauthenticatedRequestReturns401() {
        given().contentType(ContentType.JSON)
                .body(links("https://slides.test/deck", null, null, null))
                .put("/api/boards/" + board.id + "/links")
                .then().statusCode(401);
    }

    @Test
    void unknownBoardIsRejected() {
        // BoardAccess.require probably throws first (403/404). Adjust to match.
        putLinks(owner, 999_999L, links("https://slides.test/deck", null, null, null)).statusCode(404);
    }

    // ---------- cleaning and validation ----------

    @Test
    void blankLinksAreStoredAsNull() {
        data.setLinks(board.id, "https://old.test/a", "https://old.test/b", "https://old.test/c", "https://old.test/d");

        putLinks(owner, board.id, links("", "   ", null, "https://wiki.test/docs"))
                .statusCode(200)
                .body("presentationLink", nullValue())
                .body("demoLink", nullValue())
                .body("reportLink", nullValue())
                .body("documentationLink", equalTo("https://wiki.test/docs"));

        Board saved = data.reloadBoard(board.id);
        assertNull(saved.presentationLink);
        assertNull(saved.demoLink);
        assertNull(saved.reportLink);
        assertEquals("https://wiki.test/docs", saved.documentationLink);
    }

    @Test
    void linksAreTrimmed() {
        putLinks(owner, board.id, links("  https://slides.test/deck  ", null, null, null))
                .statusCode(200)
                .body("presentationLink", equalTo("https://slides.test/deck"));
    }

    @Test
    void httpAndHttpsAreBothAccepted() {
        putLinks(owner, board.id, links("http://plain.test/a", "https://secure.test/b", null, null))
                .statusCode(200);
    }

    @Test
    void javascriptLinksAreRejected() {
        putLinks(owner, board.id, links("javascript:alert(1)", null, null, null)).statusCode(400);

        assertNull(data.reloadBoard(board.id).presentationLink);
    }

    @Test
    void otherSchemesAreRejected() {
        putLinks(owner, board.id, links(null, "ftp://files.test/demo", null, null)).statusCode(400);
        putLinks(owner, board.id, links(null, null, "file:///etc/passwd", null)).statusCode(400);
        putLinks(owner, board.id, links(null, null, null, "data:text/html,<script>1</script>")).statusCode(400);
    }

    @Test
    void textThatIsNotAUrlIsRejected() {
        putLinks(owner, board.id, links("not a link", null, null, null)).statusCode(400);
    }

    @Test
    void oneBadLinkRejectsTheWholeUpdate() {
        data.setLinks(board.id, "https://keep.test/a", null, null, null);

        putLinks(owner, board.id, links("https://new.test/a", "https://demo.test/ok", "javascript:alert(1)", null))
                .statusCode(400);

        // nothing was partly applied
        Board saved = data.reloadBoard(board.id);
        assertEquals("https://keep.test/a", saved.presentationLink);
        assertNull(saved.demoLink);
    }

    // ---------- read back ----------

    @Test
    void savedLinksAppearOnTheBoardEndpoint() {
        putLinks(owner, board.id, links("https://slides.test/deck", null, "https://docs.test/report", null))
                .statusCode(200);

        given().cookie("token", tokenFor(owner))
                .get("/api/boards/" + board.id)
                .then().statusCode(200)
                .body("presentationLink", equalTo("https://slides.test/deck"))
                .body("reportLink", equalTo("https://docs.test/report"))
                .body("demoLink", nullValue());
    }

    @Test
    void membersWithAnyRoleCanReadTheLinks() {
        data.setLinks(board.id, "https://slides.test/deck", null, null, null);
        User guest = data.user("Guest");
        data.member(board, guest, BoardRole.GUEST);

        given().cookie("token", tokenFor(guest))
                .get("/api/boards/" + board.id)
                .then().statusCode(200)
                .body("presentationLink", equalTo("https://slides.test/deck"));
    }

    @Test
    void savingToOneBoardDoesNotTouchAnother() {
        Board other = data.board("Other board");
        data.member(other, owner, BoardRole.OWNER);
        data.setLinks(other.id, "https://other.test/a", null, null, null);

        putLinks(owner, board.id, links("https://slides.test/deck", null, null, null)).statusCode(200);

        assertEquals("https://other.test/a", data.reloadBoard(other.id).presentationLink);
    }
}
