package com.team.kanban.email;

import com.team.kanban.board.Board;
import com.team.kanban.board.BoardRole;
import com.team.kanban.user.User;
import io.quarkus.mailer.MockMailbox;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.response.ValidatableResponse;
import io.smallrye.jwt.build.Jwt;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.equalTo;
import static org.junit.jupiter.api.Assertions.assertEquals;

@QuarkusTest
class InvitationResourceTest {

    @Inject TestData data;
    @Inject MockMailbox mailbox;

    Board board;
    User owner;

    @BeforeEach
    void setUp() {
        mailbox.clear();
        owner = data.user("Owner");
        board = data.board("HTTP board");
        data.member(board, owner, BoardRole.OWNER);
    }

    private String tokenFor(User user) {
        return Jwt.issuer("kanban")
                .subject(String.valueOf(user.userId))
                .groups("user")
                .sign();
    }

    private ValidatableResponse invite(User as, long boardId, String body) {
        return given()
                .cookie("token", tokenFor(as))
                .contentType(ContentType.JSON)
                .body(body)
                .post("/api/boards/" + boardId + "/invitations")
                .then();
    }

    @Test
    void ownerInviteReturns201AndSendsEmail() {
        String email = "new-" + java.util.UUID.randomUUID() + "@test.com";

        invite(owner, board.id, "{\"email\":\"" + email + "\"}").statusCode(201);

        assertEquals(1, mailbox.getMailsSentTo(email).size());
    }

    @Test
    void unauthenticatedInviteReturns401() {
        given().contentType(ContentType.JSON)
                .body("{\"email\":\"x@test.com\"}")
                .post("/api/boards/" + board.id + "/invitations")
                .then().statusCode(401);
    }

    @Test
    void nonMemberReturns403() {
        User stranger = data.user("Stranger");

        invite(stranger, board.id, "{\"email\":\"x@test.com\"}").statusCode(403);
    }

    @Test
    void invalidEmailReturns400() {
        invite(owner, board.id, "{\"email\":\"not-an-email\"}").statusCode(400);
    }

    @Test
    void unknownBoardReturns404() {
        invite(owner, 999_999L, "{\"email\":\"x@test.com\"}").statusCode(404);
    }

    @Test
    void existingMemberReturns409() {
        User member = data.user("Member");
        data.member(board, member, BoardRole.GUEST);

        invite(owner, board.id, "{\"email\":\"" + member.userEmail + "\"}").statusCode(409);
    }

    @Test
    void fullInviteAndAcceptFlow() {
        User invitee = data.user("Invitee");

        invite(owner, board.id, "{\"email\":\"" + invitee.userEmail + "\"}").statusCode(201);

        var mail = mailbox.getMailsSentTo(invitee.userEmail).getFirst();
        var matcher = java.util.regex.Pattern.compile("/invite/(\\S+)").matcher(mail.getText());
        matcher.find();
        String token = matcher.group(1);

        given().cookie("token", tokenFor(invitee))
                .post("/api/invitations/" + token + "/accept")
                .then().statusCode(200)
                .body("boardId", equalTo(board.id.intValue()));

        // second use of the same link is rejected
        given().cookie("token", tokenFor(invitee))
                .post("/api/invitations/" + token + "/accept")
                .then().statusCode(404);
    }

    @Test
    void developerCannotInvite() {
        User dev = data.user("Dev");
        data.member(board, dev, BoardRole.DEVELOPER);

        invite(dev, board.id, "{\"email\":\"x@test.com\"}").statusCode(403);
        assertEquals(0, mailbox.getTotalMessagesSent());
    }

    @Test
    void acceptingWithoutACookieReturns401() {
        given().post("/api/invitations/whatever/accept").then().statusCode(401);
    }

    @Test
    void acceptingAsTheWrongUserReturns403ThenTheRightUserStillWorks() {
        User invitee = data.user("Invitee");
        User other = data.user("Other");
        invite(owner, board.id, "{\"email\":\"" + invitee.userEmail + "\"}").statusCode(201);
        var m = java.util.regex.Pattern.compile("/invite/(\\S+)")
                .matcher(mailbox.getMailsSentTo(invitee.userEmail).getFirst().getText());
        m.find();
        String token = m.group(1);

        given().cookie("token", tokenFor(other)).post("/api/invitations/" + token + "/accept").then().statusCode(403);
        given().cookie("token", tokenFor(invitee)).post("/api/invitations/" + token + "/accept").then().statusCode(200);
    }
}