package com.team.kanban.authentication;

public record DisableTwoFactorRequest(String password, String code) {}
