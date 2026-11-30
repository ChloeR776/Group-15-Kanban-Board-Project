package com.team.kanban.email;

import com.team.kanban.authentication.CurrentUser;
import com.team.kanban.user.User;
import io.quarkus.logging.Log;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;

@Path("/api")
public class EmailResource {

    @Inject CurrentUser currentUser;
    @Inject EmailService emailService;

    private User me() {
        User u = User.find("userId", currentUser.id()).firstResult();
        if (u == null) throw new NotAuthorizedException("Bearer");
        return u;
    }

    @Path("/invitations/{token}/accept")
    @POST
    public Response accept(@PathParam("token") String token) {
        emailService.accept(token, me());
        return Response.noContent().build();
    }

    public record NotificationPrefs(boolean emailNotifications) {}

    @PUT
    @Path("/users/me/notifications")
    @Transactional
    public Response setNotifications(NotificationPrefs prefs) {
        User u = me();
        u.emailNotifications = prefs.emailNotifications();
        return Response.noContent().build();
    }
}
