package com.team.kanban.email;

import com.team.kanban.authentication.CurrentUser;
import com.team.kanban.user.User;
import com.team.kanban.email.EmailService;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Response;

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
        Long boardId = emailService.accept(token, me());
        return Response.ok(java.util.Map.of("boardId", boardId)).build();
    }
}
