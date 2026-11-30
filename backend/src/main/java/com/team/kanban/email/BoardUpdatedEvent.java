package com.team.kanban.email;

import java.util.List;

public record BoardUpdatedEvent(String boardName, String summary, List<String> recipientEmails) {}
