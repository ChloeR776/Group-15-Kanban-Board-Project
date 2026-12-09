package com.team.kanban.authentication;

import com.team.kanban.user.User;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

@ApplicationScoped
public class EmailVerificationService {

	public static final Duration LINK_LIFETIME = Duration.ofHours(24);

	@Inject
	Event<VerificationEmailRequestedEvent> verificationEmails;

	@Transactional(Transactional.TxType.MANDATORY)
	public void sendLink(User user) {
		EmailVerification.deleteForUser(user.userId);
		String token = SecureTokens.newToken();
		EmailVerification verification = new EmailVerification();
		verification.userId = user.userId;
		verification.tokenHash = SecureTokens.sha256(token);
		verification.expiresAt = LocalDateTime.now().plus(LINK_LIFETIME);
		verification.persist();
		verificationEmails.fire(new VerificationEmailRequestedEvent(user.userEmail, token));
	}
}
