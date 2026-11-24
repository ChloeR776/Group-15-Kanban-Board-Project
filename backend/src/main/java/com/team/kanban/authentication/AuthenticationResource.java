package com.team.kanban.authentication;

import com.team.kanban.user.User;
import io.quarkus.elytron.security.common.BcryptUtil;
import io.quarkus.security.Authenticated;
import io.smallrye.jwt.build.Jwt;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;
import org.eclipse.microprofile.jwt.JsonWebToken;
import java.time.Duration;
import java.util.Map;

@Path("/api/authentication")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class AuthenticationResource {

    @Inject JsonWebToken jwt;

    @POST @Path("/login") @PermitAll
    public Response login(LoginRequest req) {
        if (req == null || req.email() == null || req.password() == null)
            return Response.status(400).build();

        User u = User.findByEmail(req.email().trim().toLowerCase());
        if (u == null || !BcryptUtil.matches(req.password(), u.userPassword))
            return Response.status(401).build();

        String token = Jwt.issuer("kanban")
                .subject(u.userId.toString())
                .groups("user")
                .expiresIn(Duration.ofHours(8))
                .sign();

        return Response.ok(Map.of("userId", u.userId, "username", u.username))
                .cookie(authCookie(token, 8 * 60 * 60))
                .build();
    }

    @POST @Path("/logout") @PermitAll
    public Response logout() {
        return Response.noContent().cookie(authCookie("", 0)).build();
    }

    @GET @Path("/me") @Authenticated
    public Map<String, Object> me() {
        User u = User.findById(Long.valueOf(jwt.getSubject()));
        if (u == null) throw new NotAuthorizedException("Bearer");
        return Map.of("userId", u.userId, "username", u.username, "email", u.userEmail);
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