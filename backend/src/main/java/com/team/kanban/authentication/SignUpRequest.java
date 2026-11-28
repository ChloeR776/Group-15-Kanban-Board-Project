package com.team.kanban.authentication;

public record SignUpRequest(String email, String password, String confirmPassword) {}
