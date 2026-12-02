package com.team.kanban.email;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.inject.Inject;

@ApplicationScoped
public class InvitationMailer {

    @Inject EmailService emailService;

    void onInvitationCreated(
            @Observes(during = TransactionPhase.AFTER_SUCCESS) InvitationCreatedEvent e) {
        emailService.sendInvitation(e.to(), e.boardName(), e.inviterName(), e.token());
    }
}
