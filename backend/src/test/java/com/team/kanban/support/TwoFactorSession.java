package com.team.kanban.support;

import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.exceptions.CodeGenerationException;
import io.restassured.http.ContentType;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static io.restassured.RestAssured.given;

public final class TwoFactorSession {

	public record EnabledAccount(String email, String secret, List<String> recoveryCodes, String token) {
	}

	private TwoFactorSession() {
	}

	public static String codeFor(String secret, int stepsFromNow) {
		long step = Instant.now().getEpochSecond() / 30 + stepsFromNow;
		try {
			return new DefaultCodeGenerator(HashingAlgorithm.SHA1, 6).generate(secret, step);
		} catch (CodeGenerationException e) {
			throw new IllegalStateException(e);
		}
	}

	public static String wrongCodeFor(String secret) {
		return codeFor(secret, 100);
	}

	public static String startSetup(String token) {
		return given()
				.cookie("token", token)
				.contentType(ContentType.JSON)
				.body(Map.of("password", TestSession.NEW_PASSWORD))
				.when().post("/api/authentication/two-factor/setup")
				.then().statusCode(200)
				.extract().path("secret");
	}

	public static EnabledAccount newAccountWithTwoFactor() {
		String email = TestSession.newEmail();
		String token = TestSession.signUp(email);
		String secret = startSetup(token);
		List<String> recoveryCodes = given()
				.cookie("token", token)
				.contentType(ContentType.JSON)
				.body(Map.of("code", codeFor(secret, 0)))
				.when().post("/api/authentication/two-factor/enable")
				.then().statusCode(200)
				.extract().path("recoveryCodes");
		return new EnabledAccount(email, secret, recoveryCodes, token);
	}

	public static String startLogin(String email) {
		return given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", email, "password", TestSession.NEW_PASSWORD))
				.when().post("/api/authentication/login")
				.then().statusCode(200)
				.extract().cookie("pending_login");
	}
}
