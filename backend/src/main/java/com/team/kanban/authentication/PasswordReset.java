package com.team.kanban.authentication;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "PasswordResets")
public class PasswordReset extends PanacheEntityBase {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	public Long passwordResetId;

	public Long userId;
	public String tokenHash;
	public LocalDateTime expiresAt;
	public LocalDateTime codeVerifiedAt;

	@Column(insertable = false, updatable = false)
	public LocalDateTime createdAt;

	public boolean isUsable() {
		return expiresAt.isAfter(LocalDateTime.now());
	}

	public static PasswordReset findByTokenHash(String tokenHash) {
		return find("tokenHash", tokenHash).firstResult();
	}

	public static boolean requestedRecently(Long userId, LocalDateTime since) {
		return count("userId = ?1 and createdAt > ?2", userId, since) > 0;
	}

	public static void deleteForUser(Long userId) {
		delete("userId", userId);
	}
}
