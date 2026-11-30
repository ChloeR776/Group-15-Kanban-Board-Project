package com.team.kanban.email;

import com.team.kanban.board.Board;
import com.team.kanban.board.BoardMember;
import com.team.kanban.user.User;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;

import java.util.List;
import java.util.Objects;

@ApplicationScoped
public class BoardNotificationService {

    @Inject Event<BoardUpdatedEvent> events;

    public void boardChanged(Board board, User actor, String summary) {
        List<String> recipients = BoardMember.listForBoard(board.id).stream()
                .map(m -> m.userId)
                .filter(userId -> !userId.equals(actor.userId))
                .map(userId -> (User) User.findById(userId))
                .filter(Objects::nonNull)
                .filter(u -> u.emailNotifications)
                .map(u -> u.userEmail)
                .toList();

        if (!recipients.isEmpty()){
            events.fire((new BoardUpdatedEvent(board.name, summary, recipients)));
        }
    }
}
