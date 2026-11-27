package com.team.kanban.authentication;

import com.team.kanban.support.TestSession;
import com.team.kanban.support.TwoFactorSession;
import com.team.kanban.support.TwoFactorSession.EnabledAccount;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import io.restassured.response.ValidatableResponse;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.startsWith;

@QuarkusTest
class TwoFactorTest {

	private static ValidatableResponse submitLoginCode(String pendingLogin, String code) {
		return given()
				.cookie("pending_login", pendingLogin)
				.contentType(ContentType.JSON)
				.body(Map.of("code", code))
				.when().post("/api/authentication/login/two-factor")
				.then();
	}

	private static ValidatableResponse enable(String token, String code) {
		return given()
				.cookie("token", token)
				.contentType(ContentType.JSON)
				.body(Map.of("code", code))
				.when().post("/api/authentication/two-factor/enable")
				.then();
	}

	private static ValidatableResponse disable(String token, String password, String code) {
		return given()
				.cookie("token", token)
				.contentType(ContentType.JSON)
				.body(Map.of("password", password, "code", code))
				.when().post("/api/authentication/two-factor/disable")
				.then();
	}

	private static String signIn(EnabledAccount account) {
		String pendingLogin = TwoFactorSession.startLogin(account.email());
		return submitLoginCode(pendingLogin, account.recoveryCodes().get(0))
				.statusCode(200)
				.extract().cookie("token");
	}

	@Test
	void setupReturnsSecretAndQrCode() {
		given()
				.cookie("token", TestSession.signUp(TestSession.newEmail()))
				.contentType(ContentType.JSON)
				.when().post("/api/authentication/two-factor/setup")
				.then()
				.statusCode(200)
				.body("secret", notNullValue())
				.body("qrCode", startsWith("data:image/png;base64,"));
	}

	@Test
	void setupNeedsLogin() {
		given()
				.contentType(ContentType.JSON)
				.when().post("/api/authentication/two-factor/setup")
				.then().statusCode(401);
	}

	@Test
	void wrongCodeDoesNotEnable() {
		String token = TestSession.signUp(TestSession.newEmail());
		String secret = TwoFactorSession.startSetup(token);

		enable(token, TwoFactorSession.wrongCodeFor(secret)).statusCode(400);

		given()
				.cookie("token", token)
				.when().get("/api/authentication/me")
				.then().body("twoFactorEnabled", equalTo(false));
	}

	@Test
	void enableReturnsEightRecoveryCodes() {
		String token = TestSession.signUp(TestSession.newEmail());
		String secret = TwoFactorSession.startSetup(token);

		enable(token, TwoFactorSession.codeFor(secret, 0))
				.statusCode(200)
				.body("recoveryCodes", hasSize(8));

		given()
				.cookie("token", token)
				.when().get("/api/authentication/me")
				.then().body("twoFactorEnabled", equalTo(true));
	}

	@Test
	void setupWhenAlreadyEnabledConflicts() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();

		given()
				.cookie("token", signIn(account))
				.contentType(ContentType.JSON)
				.when().post("/api/authentication/two-factor/setup")
				.then().statusCode(409);
	}

	@Test
	void loginAsksForCode() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();

		given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", account.email(), "password", TestSession.NEW_PASSWORD))
				.when().post("/api/authentication/login")
				.then()
				.statusCode(200)
				.body("twoFactorRequired", equalTo(true))
				.cookie("pending_login", notNullValue())
				.header("Set-Cookie", not(containsString("token=")));
	}

	@Test
	void appCodeCompletesLogin() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String pendingLogin = TwoFactorSession.startLogin(account.email());

		String token = submitLoginCode(pendingLogin, TwoFactorSession.codeFor(account.secret(), 1))
				.statusCode(200)
				.body("email", equalTo(account.email()))
				.extract().cookie("token");

		given()
				.cookie("token", token)
				.when().get("/api/authentication/me")
				.then().statusCode(200);
	}

	@Test
	void wrongCodeRejectedAtLogin() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String pendingLogin = TwoFactorSession.startLogin(account.email());

		submitLoginCode(pendingLogin, TwoFactorSession.wrongCodeFor(account.secret()))
				.statusCode(400)
				.header("Set-Cookie", not(containsString("token=")));
	}

	@Test
	void usedCodeCannotBeReused() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String pendingLogin = TwoFactorSession.startLogin(account.email());

		submitLoginCode(pendingLogin, TwoFactorSession.codeFor(account.secret(), 0)).statusCode(400);
	}

	@Test
	void recoveryCodeWorksOnce() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String recoveryCode = account.recoveryCodes().get(0);

		submitLoginCode(TwoFactorSession.startLogin(account.email()), recoveryCode).statusCode(200);
		submitLoginCode(TwoFactorSession.startLogin(account.email()), recoveryCode).statusCode(400);
	}

	@Test
	void tooManyWrongCodesLocksLogin() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String pendingLogin = TwoFactorSession.startLogin(account.email());
		String wrongCode = TwoFactorSession.wrongCodeFor(account.secret());

		for (int attempt = 1; attempt < TwoFactorService.MAX_FAILED_ATTEMPTS; attempt++) {
			submitLoginCode(pendingLogin, wrongCode).statusCode(400);
		}
		submitLoginCode(pendingLogin, wrongCode).statusCode(429);
		submitLoginCode(pendingLogin, TwoFactorSession.codeFor(account.secret(), 1)).statusCode(429);
	}

	@Test
	void codeWithoutPendingLoginRejected() {
		given()
				.contentType(ContentType.JSON)
				.body(Map.of("code", "123456"))
				.when().post("/api/authentication/login/two-factor")
				.then().statusCode(401);
	}

	@Test
	void pendingLoginCannotReachBoards() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();
		String pendingLogin = TwoFactorSession.startLogin(account.email());

		given()
				.cookie("token", pendingLogin)
				.when().get("/api/boards")
				.then().statusCode(403);
	}

	@Test
	void disableNeedsCorrectPassword() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();

		disable(signIn(account), "Wr0ng!Pass", account.recoveryCodes().get(1)).statusCode(400);
	}

	@Test
	void disableTurnsOffCodeAtLogin() {
		EnabledAccount account = TwoFactorSession.newAccountWithTwoFactor();

		disable(signIn(account), TestSession.NEW_PASSWORD, account.recoveryCodes().get(1)).statusCode(204);

		given()
				.contentType(ContentType.JSON)
				.body(Map.of("email", account.email(), "password", TestSession.NEW_PASSWORD))
				.when().post("/api/authentication/login")
				.then()
				.statusCode(200)
				.cookie("token", notNullValue());
	}
}
