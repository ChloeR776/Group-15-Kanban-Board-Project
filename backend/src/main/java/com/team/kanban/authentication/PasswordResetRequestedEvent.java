package com.team.kanban.authentication;

public record PasswordResetRequestedEvent(String to, String token) {}
