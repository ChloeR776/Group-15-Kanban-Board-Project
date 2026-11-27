package com.team.kanban.email;

import io.quarkus.mailer.Mail;
import io.quarkus.mailer.Mailer;
import io.smallrye.common.annotation.Blocking;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.QueryParam;

import static com.team.kanban.user.User.findById;

@Path("/mail")
public class MailResource {

    @Inject
    Mailer mailer;

    @GET
    @Blocking
    public String sendJoinEmail(@QueryParam("userId") int userId){
        mailer.send(
                Mail.withText("robinsonci@cardiff.ac.uk", "Join Link: Kanban Board", "You have been invited to join a kanban board. Please use the following link: PLACEHOLDER ")
        );
        return "Email sent";
    }

}
