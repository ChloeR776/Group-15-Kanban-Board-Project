package com.team.kanban.email;

import com.team.kanban.board.Board;
import com.team.kanban.board.BoardMember;
import com.team.kanban.board.BoardRole;
import com.team.kanban.user.User;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@ApplicationScoped
public class TestData {

    @Transactional
    public User user(String name) {
        String unique = UUID.randomUUID().toString().substring(0, 8);
        User u = new User();
        u.username = name + "-" + unique;
        u.userEmail = name.toLowerCase() + "-" + unique + "@test.com";
        u.userPassword = "not-a-real-hash";
        u.persist();
        return u;
    }


    @Transactional
    public Board board(String name) {
        Board b = new Board();
        b.name = name;
        // set any other NOT NULL columns your Board table requires
        b.persist();
        return b;
    }

    @Transactional
    public void member(Board board, User user, BoardRole role) {
        BoardMember m = new BoardMember();
        m.boardId = board.id;
        m.userId = user.userId;
        m.role = role;
        m.persist();
    }

    @Transactional
    public void expireInvitationFor(String email) {
        EmailInvitation inv = EmailInvitation.find("email", email).firstResult();
        inv.expiresAt = Instant.now().minus(1, ChronoUnit.HOURS);
    }

    @Transactional
    public long invitationCount(String email) {
        return EmailInvitation.count("email", email);
    }

    @Transactional
    public String storedTokenHash(String email) {
        EmailInvitation inv = EmailInvitation.find("email", email).firstResult();
        return inv.tokenHash;
    }

    @Transactional
    public boolean isMember(Board board, User user) {
        return BoardMember.findMember(board.id, user.userId).isPresent();
    }

    @Transactional
    public BoardRole roleOf(Board board, User user) {
        return BoardMember.findMember(board.id, user.userId).orElseThrow().role;
    }
}