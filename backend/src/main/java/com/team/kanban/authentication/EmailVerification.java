package com.team.kanban.authentication;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "EmailVerifications")
public class EmailVerification extends PanacheEntityBase {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	public Long emailVerificationId;

	public Long userId;
	public String tokenHash;
	public LocalDateTime expiresAt;

	@Column(insertable = false, updatable = false)
	public LocalDateTime createdAt;

	public boolean isUsable() {
		return expiresAt.isAfter(LocalDateTime.now());
	}

	public static EmailVerification findByTokenHash(String tokenHash) {
		return find("tokenHash", tokenHash).firstResult();
	}

	public static boolean sentRecently(Long userId, LocalDateTime since) {
		return count("userId = ?1 and createdAt > ?2", userId, since) > 0;
	}

	public static void deleteForUser(Long userId) {
		delete("userId", userId);
	}
}
