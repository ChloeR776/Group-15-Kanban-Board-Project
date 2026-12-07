package com.team.kanban.authentication;

import com.team.kanban.common.ApiError;
import com.team.kanban.user.User;
import io.quarkus.elytron.security.common.BcryptUtil;
import io.quarkus.security.Authenticated;
import io.smallrye.jwt.auth.principal.JWTParser;
import io.smallrye.jwt.auth.principal.ParseException;
import io.smallrye.jwt.build.Jwt;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;
import jakarta.ws.rs.core.Response.Status;
import org.eclipse.microprofile.jwt.JsonWebToken;
import java.time.Duration;
import java.util.Map;
import java.util.regex.Pattern;

@Path("/api/authentication")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthenticationResource {

    private static final Pattern EMAIL_FORMAT = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final int SESSION_SECONDS = 8 * 60 * 60;
    private static final int PENDING_LOGIN_SECONDS = 5 * 60;
    private static final String PENDING_LOGIN_COOKIE = "pending_login";
    private static final String PENDING_LOGIN_GROUP = "two-factor-pending";

    @Inject JsonWebToken jwt;
    @Inject JWTParser jwtParser;
    @Inject TwoFactorService twoFactorService;
    @Inject EmailVerificationService emailVerificationService;

    @POST @Path("/login") @PermitAll
    public Response login(LoginRequest req) {
        if (req == null || req.email() == null || req.password() == null)
            return Response.status(400).build();

        User u = User.findByEmail(req.email().trim().toLowerCase());
        if (u == null || !BcryptUtil.matches(req.password(), u.userPassword))
            return Response.status(401).build();

        if (u.totpEnabled)
            return Response.ok(Map.of("twoFactorRequired", true))
                    .cookie(pendingLoginCookie(issuePendingLoginToken(u), PENDING_LOGIN_SECONDS))
                    .build();

        return Response.ok(userDetails(u))
                .cookie(authCookie(issueToken(u), SESSION_SECONDS))
                .build();
    }

    @POST @Path("/login/two-factor") @PermitAll @Transactional
    public Response loginWithCode(@CookieParam(PENDING_LOGIN_COOKIE) String pendingLoginToken, CodeRequest req) {
        User u = pendingLoginUser(pendingLoginToken);
        if (u == null || !u.totpEnabled)
            return TwoFactorResource.problem(Status.UNAUTHORIZED, "Your sign-in has expired. Please sign in again.");

        CodeCheck result = twoFactorService.check(u, req == null ? null : req.code(), true);
        if (result != CodeCheck.ACCEPTED)
            return TwoFactorResource.codeProblem(result);

        return Response.ok(userDetails(u))
                .cookie(authCookie(issueToken(u), SESSION_SECONDS), pendingLoginCookie("", 0))
                .build();
    }

    @POST @Path("/sign-up") @PermitAll @Transactional
    public Response signUp(SignUpRequest req) {
        if (req == null || req.email() == null || req.email().isBlank())
            throw ApiError.of(Status.BAD_REQUEST, "Enter an email address.");

        String email = req.email().trim().toLowerCase();
        if (email.length() > 255 || !EMAIL_FORMAT.matcher(email).matches())
            throw ApiError.of(Status.BAD_REQUEST, "Enter a valid email address.");

        String passwordProblem = PasswordRules.problemWith(req.password());
        if (passwordProblem != null)
            throw ApiError.of(Status.BAD_REQUEST, passwordProblem);

        if (!req.password().equals(req.confirmPassword()))
            throw ApiError.of(Status.BAD_REQUEST, "Passwords don't match.");

        if (User.findByEmail(email) != null)
            throw ApiError.of(Status.CONFLICT, "An account already uses that email address.");

        User u = new User();
        u.username = email;
        u.userEmail = email;
        u.userPassword = BcryptUtil.bcryptHash(req.password());
        u.emailVerified = false;
        u.persist();
        emailVerificationService.sendLink(u);

        return Response.status(Status.CREATED)
                .entity(userDetails(u))
                .cookie(authCookie(issueToken(u), SESSION_SECONDS))
                .build();
    }

    @POST @Path("/logout") @PermitAll
    public Response logout() {
        return Response.noContent().cookie(authCookie("", 0), pendingLoginCookie("", 0)).build();
    }

    @GET @Path("/me") @Authenticated
    public Map<String, Object> me() {
        User u = User.findById(Long.valueOf(jwt.getSubject()));
        if (u == null) throw new NotAuthorizedException("Bearer");
        return userDetails(u);
    }

    private Map<String, Object> userDetails(User u) {
        return Map.of(
                "userId", u.userId,
                "username", u.username,
                "email", u.userEmail,
                "emailVerified", u.emailVerified,
                "twoFactorEnabled", u.totpEnabled
        );
    }

    private String issueToken(User u) {
        return Jwt.issuer("kanban")
                .subject(u.userId.toString())
                .groups("user")
                .claim(SessionVersions.CLAIM, u.sessionVersion)
                .expiresIn(Duration.ofSeconds(SESSION_SECONDS))
                .sign();
    }

    private String issuePendingLoginToken(User u) {
        return Jwt.issuer("kanban")
                .subject(u.userId.toString())
                .groups(PENDING_LOGIN_GROUP)
                .expiresIn(Duration.ofSeconds(PENDING_LOGIN_SECONDS))
                .sign();
    }

    private User pendingLoginUser(String pendingLoginToken) {
        if (pendingLoginToken == null || pendingLoginToken.isBlank())
            return null;
        try {
            JsonWebToken pendingLogin = jwtParser.parse(pendingLoginToken);
            if (!pendingLogin.getGroups().contains(PENDING_LOGIN_GROUP))
                return null;
            return User.findById(Long.valueOf(pendingLogin.getSubject()), LockModeType.PESSIMISTIC_WRITE);
        } catch (ParseException e) {
            return null;
        }
    }

    private NewCookie pendingLoginCookie(String value, int maxAge) {
        return new NewCookie.Builder(PENDING_LOGIN_COOKIE)
                .value(value).path("/api/authentication/login").maxAge(maxAge)
                .httpOnly(true)
                .sameSite(NewCookie.SameSite.STRICT)
                .secure(false)
                .build();
    }

    private NewCookie authCookie(String value, int maxAge) {
        return new NewCookie.Builder("token")
                .value(value).path("/").maxAge(maxAge)
                .httpOnly(true)
                .sameSite(NewCookie.SameSite.STRICT)
                .secure(false)
                .build();
    }
}
