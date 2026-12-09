package com.team.kanban.support;

import com.team.kanban.user.User;
import io.quarkus.hibernate.orm.panache.Panache;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.transaction.Transactional;

import java.time.LocalDateTime;

@ApplicationScoped
public class LinkClock {

	@Transactional
	public void expireResetLinks(String email) {
		setTime("PasswordResets", "expiresAt", email, LocalDateTime.now().minusMinutes(1));
	}

	@Transactional
	public void expireVerificationLinks(String email) {
		setTime("EmailVerifications", "expiresAt", email, LocalDateTime.now().minusMinutes(1));
	}

	@Transactional
	public void backdateVerificationEmails(String email) {
		setTime("EmailVerifications", "createdAt", email, LocalDateTime.now().minusMinutes(5));
	}

	private void setTime(String table, String column, String email, LocalDateTime time) {
		Panache.getEntityManager()
				.createNativeQuery("UPDATE " + table + " SET " + column + " = ?1 WHERE userId = ?2")
				.setParameter(1, time)
				.setParameter(2, User.findByEmail(email.toLowerCase()).userId)
				.executeUpdate();
	}
}
