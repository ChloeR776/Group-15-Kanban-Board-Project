package com.team.kanban.task;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class TaskDtos {

    private TaskDtos() {
    }

    public interface TaskFields {
        String title();

        String status();

        String description();

        LocalDate dueDate();

        String context();

        String aiToolUsed();

        String type();

        Long assigneeId();
    }

    public record TaskResponse(Long id, String title, String status, String description, LocalDateTime creationDate,
                               LocalDate dueDate, String context, String aiToolUsed, String type, Long assigneeId,
                               Long version) {
    }

    public record UpdateTaskRequest(String title, String status, String description, LocalDate dueDate, String context,
                                    String aiToolUsed, String type, Long assigneeId,
                                    Long version) implements TaskFields {
    }

    public record CreateTaskRequest(String title, String status, String description, LocalDate dueDate, String context,
                                    String aiToolUsed, String type, Long assigneeId) implements TaskFields {
    }
}
