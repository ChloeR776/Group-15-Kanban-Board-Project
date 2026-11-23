package com.team.kanban.authentication;

import com.team.kanban.support.TestSession;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;

@QuarkusTest
class AuthenticationResourceTest {

	@Test
	void loginSetsCookie() {
		given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", TestSession.ADMIN_EMAIL, "password", "Admin"))
				.when().post("/api/authentication/login")
				.then()
				.statusCode(200)
				.cookie("token", notNullValue())
				.body("username", equalTo("Admin"));
	}

	@Test
	void loginWithWrongPassword() {
		given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", TestSession.ADMIN_EMAIL, "password", "wrong"))
				.when().post("/api/authentication/login")
				.then().statusCode(401);
	}

	@Test
	void loginWithUnknownEmail() {
		given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", "nobody@test.com", "password", "Admin"))
				.when().post("/api/authentication/login")
				.then().statusCode(401);
	}

	@Test
	void meReturnsLoggedInUser() {
		given()
				.cookie("token", TestSession.loginAs(TestSession.ADMIN_EMAIL))
				.when().get("/api/authentication/me")
				.then()
				.statusCode(200)
				.body("email", equalTo(TestSession.ADMIN_EMAIL));
	}

	@Test
	void meWithoutCookie() {
		given()
				.when().get("/api/authentication/me")
				.then().statusCode(401);
	}

	@Test
	void meWithFakeToken() {
		given()
				.cookie("token", "not.a.token")
				.when().get("/api/authentication/me")
				.then().statusCode(401);
	}

	@Test
	void apiNeedsLoginByDefault() {
		given()
				.when().get("/api/unprotected")
				.then().statusCode(401);
	}

	@Test
	void logoutClearsCookie() {
		given()
				.contentType(ContentType.JSON)
				.when().post("/api/authentication/logout")
				.then()
				.statusCode(204)
				.header("Set-Cookie", containsString("Max-Age=0"));
	}
}
