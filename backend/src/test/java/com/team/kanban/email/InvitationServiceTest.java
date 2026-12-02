package com.team.kanban.email;

import com.team.kanban.board.Board;
import com.team.kanban.board.BoardRole;
import com.team.kanban.user.User;
import io.quarkus.mailer.MockMailbox;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.NotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

@QuarkusTest
class InvitationServiceTest {

    @Inject EmailService emailService;
    @Inject TestData data;
    @Inject MockMailbox mailbox;

    Board board;
    User owner;
    String inviteeEmail;

    @BeforeEach
    void setUp() {
        mailbox.clear();
        owner = data.user("Owner");
        board = data.board("Test board");
        data.member(board, owner, BoardRole.OWNER);
        inviteeEmail = "invitee-" + java.util.UUID.randomUUID() + "@test.com";
    }

    private String tokenFromEmail(String to) {
        var mails = mailbox.getMailsSentTo(to);
        assertEquals(1, mails.size(), "expected exactly one email to " + to);
        Matcher m = Pattern.compile("/invite/(\\S+)").matcher(mails.getFirst().getText());
        assertTrue(m.find(), "email should contain an /invite/<token> link");
        return m.group(1);
    }

    // ---------- invite ----------

    @Test
    void ownerCanInviteAndEmailIsSent() {
        emailService.invite(board.id, inviteeEmail, owner);

        var mails = mailbox.getMailsSentTo(inviteeEmail);
        assertEquals(1, mails.size());
        assertTrue(mails.getFirst().getSubject().contains("Test board"));
        assertTrue(mails.getFirst().getText().contains(owner.username));
        assertEquals(1, data.invitationCount(inviteeEmail));
    }

    @Test
    void adminCanInvite() {
        User admin = data.user("Admin");
        data.member(board, admin, BoardRole.ADMIN);

        emailService.invite(board.id, inviteeEmail, admin);

        assertEquals(1, mailbox.getMailsSentTo(inviteeEmail).size());
    }

    @Test
    void developerCannotInvite() {
        User dev = data.user("Dev");
        data.member(board, dev, BoardRole.DEVELOPER);

        assertThrows(ForbiddenException.class, () -> emailService.invite(board.id, inviteeEmail, dev));

        assertEquals(0, mailbox.getMailsSentTo(inviteeEmail).size());
        assertEquals(0, data.invitationCount(inviteeEmail));
    }

    @Test
    void guestCannotInvite() {
        User guest = data.user("Guest");
        data.member(board, guest, BoardRole.GUEST);

        assertThrows(ForbiddenException.class, () -> emailService.invite(board.id, inviteeEmail, guest));
    }

    @Test
    void nonMemberCannotInvite() {
        User stranger = data.user("Stranger");

        assertThrows(ForbiddenException.class, () -> emailService.invite(board.id, inviteeEmail, stranger));
        assertEquals(0, mailbox.getMailsSentTo(inviteeEmail).size());
    }

    @Test
    void unknownBoardIsNotFound() {
        assertThrows(NotFoundException.class, () -> emailService.invite(999_999L, inviteeEmail, owner));
    }

    @Test
    void invitingExistingMemberIsConflict() {
        User existing = data.user("Existing");
        data.member(board, existing, BoardRole.GUEST);

        ClientErrorException e = assertThrows(ClientErrorException.class,
                () -> emailService.invite(board.id, existing.userEmail, owner));

        assertEquals(409, e.getResponse().getStatus());
        assertEquals(0, mailbox.getMailsSentTo(existing.userEmail).size());
    }

    @Test
    void emailIsNormalisedToLowercase() {
        emailService.invite(board.id, "  " + inviteeEmail.toUpperCase() + " ", owner);

        assertEquals(1, mailbox.getMailsSentTo(inviteeEmail).size());
        assertEquals(1, data.invitationCount(inviteeEmail));
    }

    @Test
    void reinvitingReplacesThePendingInvitation() {
        emailService.invite(board.id, inviteeEmail, owner);
        String firstToken = tokenFromEmail(inviteeEmail);
        mailbox.clear();

        emailService.invite(board.id, inviteeEmail, owner);
        String secondToken = tokenFromEmail(inviteeEmail);

        assertEquals(1, data.invitationCount(inviteeEmail));
        assertNotEquals(firstToken, secondToken);

        User invitee = data.user("Invitee");
        // the old link no longer works
        assertThrows(NotFoundException.class, () -> emailService.accept(firstToken, invitee));
    }

    @Test
    void onlyAHashOfTheTokenIsStored() {
        emailService.invite(board.id, inviteeEmail, owner);
        String token = tokenFromEmail(inviteeEmail);

        String stored = data.storedTokenHash(inviteeEmail);

        assertNotEquals(token, stored);
        assertEquals(EmailService.sha256(token), stored);
        assertEquals(64, stored.length());
    }

    // ---------- accept ----------

    private User inviteeAccount() {
        // An account whose email matches the one that was invited.
        User u = data.user("Invitee");
        return u;
    }

    @Test
    void acceptAddsUserAsGuestAndReturnsBoardId() {
        User invitee = inviteeAccount();
        emailService.invite(board.id, invitee.userEmail, owner);
        String token = tokenFromEmail(invitee.userEmail);

        Long boardId = emailService.accept(token, invitee);

        assertEquals(board.id, boardId);
        assertTrue(data.isMember(board, invitee));
        assertEquals(BoardRole.GUEST, data.roleOf(board, invitee));
    }

    @Test
    void acceptWithWrongAccountIsForbiddenAndAddsNobody() {
        User invitee = inviteeAccount();
        User someoneElse = data.user("Other");
        emailService.invite(board.id, invitee.userEmail, owner);
        String token = tokenFromEmail(invitee.userEmail);

        assertThrows(ForbiddenException.class, () -> emailService.accept(token, someoneElse));

        assertFalse(data.isMember(board, someoneElse));
        // the real invitee can still use the link afterwards
        assertEquals(board.id, emailService.accept(token, invitee));
    }

    @Test
    void acceptingTwiceIsNotFound() {
        User invitee = inviteeAccount();
        emailService.invite(board.id, invitee.userEmail, owner);
        String token = tokenFromEmail(invitee.userEmail);

        emailService.accept(token, invitee);

        assertThrows(NotFoundException.class, () -> emailService.accept(token, invitee));
    }

    @Test
    void expiredInvitationIsNotFound() {
        User invitee = inviteeAccount();
        emailService.invite(board.id, invitee.userEmail, owner);
        String token = tokenFromEmail(invitee.userEmail);
        data.expireInvitationFor(invitee.userEmail);

        assertThrows(NotFoundException.class, () -> emailService.accept(token, invitee));
        assertFalse(data.isMember(board, invitee));
    }

    @Test
    void unknownTokenIsNotFound() {
        User invitee = inviteeAccount();

        assertThrows(NotFoundException.class, () -> emailService.accept("not-a-real-token", invitee));
    }
}