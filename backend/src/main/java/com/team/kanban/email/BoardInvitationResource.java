package com.team.kanban.email;

import com.team.kanban.authentication.CurrentUser;
import com.team.kanban.user.User;
import io.quarkus.logging.Log;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/api/boards")
@Authenticated
public class BoardInvitationResource {

    @Inject CurrentUser currentUser;
    @Inject EmailService emailService;

    private User me() {
        User u = User.find("userId", currentUser.id()).firstResult();
        if (u == null) throw new NotAuthorizedException("Bearer");
        return u;
    }

    @POST
    @Path("/{id}/invitations")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response invite(@PathParam("id") Long id, @Valid InviteRequest req) {
        Log.info("EmailResource.invite reached, boardId="+id);
        emailService.invite(id, req.email(), me());
        return Response.status(Response.Status.CREATED).build();
    }
}
