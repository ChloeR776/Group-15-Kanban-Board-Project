package com.team.kanban.email;

public record InvitationCreatedEvent(String to, String boardName, String inviterName, String token){}

