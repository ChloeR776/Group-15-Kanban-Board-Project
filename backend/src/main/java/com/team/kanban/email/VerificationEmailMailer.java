package com.team.kanban.email;

import com.team.kanban.authentication.VerificationEmailRequestedEvent;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.enterprise.event.TransactionPhase;
import jakarta.inject.Inject;

@ApplicationScoped
public class VerificationEmailMailer {

	@Inject
	EmailService emailService;

	void onVerificationEmailRequested(@Observes(during = TransactionPhase.AFTER_SUCCESS) VerificationEmailRequestedEvent event) {
		emailService.sendEmailVerification(event.to(), event.token());
	}
}
