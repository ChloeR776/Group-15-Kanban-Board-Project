package com.team.kanban.email;

import com.team.kanban.board.BoardMember;
import com.team.kanban.board.BoardRole;
import com.team.kanban.user.User;
import com.team.kanban.board.Board;
import io.quarkus.logging.Log;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.ClientErrorException;
import jakarta.ws.rs.ForbiddenException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.core.Response;

import java.nio.charset.StandardCharsets;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

@ApplicationScoped
public class EmailService {

    @Inject Mailer mailer;
    @Inject Event<InvitationCreatedEvent> invitationEvents;

    @ConfigProperty(name = "app.frontend-url") String frontendUrl;

    public void sendInvitation(String to, String boardName, String inviterName, String token) {
        String link = frontendUrl + "/invite/" + token;
        send(to, inviterName + " invited you to \"" + boardName + "\"",
                inviterName + " invited you to join the board \"" + boardName + "\".\n\n"
                        + "Accept the invitation: " + link + "\n\nThis link expires in 7 days.");
    }

    public void sendPasswordReset(String to, String token) {
        String link = frontendUrl + "/reset-password/" + token;
        send(to, "Reset your Kanban password",
                "Someone asked to reset the password for your Kanban account.\n\n"
                        + "Reset your password: " + link + "\n\n"
                        + "This link expires in 30 minutes and can only be used once. "
                        + "If you didn't ask for this, you can ignore this email and your password won't change.");
    }

    public void sendEmailVerification(String to, String token) {
        String link = frontendUrl + "/verify-email/" + token;
        send(to, "Verify your Kanban email address",
                "Thanks for signing up to Kanban.\n\n"
                        + "Verify your email address: " + link + "\n\n"
                        + "This link expires in 24 hours. "
                        + "If you didn't create an account, you can ignore this email.");
    }

    private void send(String to, String subject, String body) {
        try {
            mailer.send(Mail.withText(to, subject, body));
        } catch (Exception e) {
            Log.warn("Failed to send email to " + to, e);
        }
    }

    @Transactional
    public void invite(Long boardId, String email, User inviter) {


        Board board = Board.findById(boardId);
        if (board == null) throw new  NotFoundException("Board not found");

        BoardMember me = BoardMember.findMember(boardId, inviter.userId).orElse(null);
        if (me == null) throw new ForbiddenException();
        if (me.role != BoardRole.OWNER && me.role != BoardRole.ADMIN) throw new ForbiddenException("Insufficient permissions to invite users");

        String normalised = email.trim().toLowerCase();

        User existing = User.findByEmail(normalised);
        if  (existing != null && BoardMember.findMember(boardId, existing.userId).isPresent())
            throw new ClientErrorException("Already a member", Response.Status.CONFLICT);

        EmailInvitation.delete(
                "boardId = ?1 and email = ?2 and acceptedAt is null", boardId, normalised);

        byte[] raw = new byte[32];
        new SecureRandom().nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);

        EmailInvitation inv = new EmailInvitation();
        inv.boardId = board.id;
        inv.email = email.trim().toLowerCase();
        inv.tokenHash = sha256(token);
        inv.invitedBy = inviter.userId;
        inv.expiresAt = Instant.now().plus(7, ChronoUnit.DAYS);
        inv.persist();

        invitationEvents.fire(
                new InvitationCreatedEvent(normalised, board.name, inviter.username, token)
        );
    }

    static String sha256(String s) {
        try {
            return HexFormat.of().formatHex(
                    java.security.MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    @Transactional
    public Long accept(String token, User currentUser) {
        EmailInvitation inv = EmailInvitation.findByTokenHash(sha256(token)).orElse(null);
        if (inv == null || inv.acceptedAt != null || inv.expiresAt.isBefore(Instant.now()))
            throw new NotFoundException();
        if (!inv.email.equalsIgnoreCase(currentUser.userEmail))
            throw new ForbiddenException();

        if (BoardMember.findMember(inv.boardId, currentUser.userId).isEmpty()) {
            BoardMember m = new BoardMember();
            m.boardId = inv.boardId;
            m.userId = currentUser.userId;
            m.role = BoardRole.GUEST;
            m.persist();
        }
        inv.acceptedAt = Instant.now();
        return inv.boardId;
    }
}
