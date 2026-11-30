package com.team.kanban.email;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.inject.Inject;

@ApplicationScoped
public class BoardNotifier {

    @Inject EmailService emailService;

    void onUpdate(@Observes(during = TransactionPhase.AFTER_SUCCESS) BoardUpdatedEvent e) {
        emailService.sendBoardUpdate(e.recipientEmails(), e.boardName(), e.summary());
    }
}
