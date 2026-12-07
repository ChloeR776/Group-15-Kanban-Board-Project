package com.team.kanban.authentication;

public final class PasswordResetRequests {

	private PasswordResetRequests() {
	}

	public record ResetEmailRequest(String email) {
	}

	public record ResetLinkRequest(String token) {
	}

	public record ResetCodeRequest(String token, String code) {
	}

	public record NewPasswordRequest(String token, String password, String confirmPassword) {
	}
}
