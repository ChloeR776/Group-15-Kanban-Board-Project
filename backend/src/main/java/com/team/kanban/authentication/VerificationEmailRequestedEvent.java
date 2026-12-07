package com.team.kanban.authentication;

public record VerificationEmailRequestedEvent(String to, String token) {}
