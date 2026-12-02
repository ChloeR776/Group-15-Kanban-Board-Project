package com.team.kanban.authentication;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;

import java.util.List;

@Entity
@Table(name = "RecoveryCodes")
public class RecoveryCode extends PanacheEntityBase {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	public Long recoveryCodeId;

	public Long userId;
	public String codeHash;

	public static List<RecoveryCode> listForUser(Long userId) {
		return list("userId", userId);
	}

	public static void deleteForUser(Long userId) {
		delete("userId", userId);
	}
}
