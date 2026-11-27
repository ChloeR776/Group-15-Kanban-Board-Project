package com.team.kanban.support;

import io.restassured.http.ContentType;

import java.util.Map;
import java.util.UUID;

import static io.restassured.RestAssured.given;

public final class TestSession {

	public static final String OWNER_EMAIL = "testEmail@test.com";
	public static final String ADMIN_EMAIL = "testAdmin@test.com";
	public static final String DEVELOPER_EMAIL = "testDeveloper@test.com";
	public static final String GUEST_EMAIL = "testUser@test.com";

	public static final long OWNER_ID = 1;
	public static final long ADMIN_ID = 2;
	public static final long DEVELOPER_ID = 3;
	public static final long GUEST_ID = 4;

	private static final Map<String, String> PASSWORDS = Map.of(
			OWNER_EMAIL, "Test",
			ADMIN_EMAIL, "Admin",
			DEVELOPER_EMAIL, "Developer",
			GUEST_EMAIL, "Guest"
	);

	private TestSession() {
	}

	public static final String NEW_PASSWORD = "Str0ng!Pass";

	public static String newEmail() {
		return "new-" + UUID.randomUUID() + "@test.com";
	}

	public static String signUp(String email) {
		return given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", email, "password", NEW_PASSWORD, "confirmPassword", NEW_PASSWORD))
				.when().post("/api/authentication/sign-up")
				.then().statusCode(201)
				.extract().cookie("token");
	}

	public static String loginAs(String email) {
		return given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", email, "password", PASSWORDS.get(email)))
				.when().post("/api/authentication/login")
				.then().statusCode(200)
				.extract().cookie("token");
	}
}
