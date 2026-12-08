package com.team.kanban.email;

import com.team.kanban.authentication.PasswordResetRequestedEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.inject.Inject;

@ApplicationScoped
public class PasswordResetMailer {

	@Inject
	EmailService emailService;

	void onPasswordResetRequested(@Observes(during = TransactionPhase.AFTER_SUCCESS) PasswordResetRequestedEvent event) {
		emailService.sendPasswordReset(event.to(), event.token());
	}
}
