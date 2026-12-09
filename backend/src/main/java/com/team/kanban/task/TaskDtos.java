package com.team.kanban.task;

import com.team.kanban.task.validation.NoSecrets;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class TaskDtos {

    public static final int MAX_TITLE_LENGTH = 50;
    public static final String STATUS_VALUES = "to-do|in-progress|review|done";
    public static final String TYPE_VALUES = "feature|bug";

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
                               Long version, LocalDateTime aiContextUpdatedAt, int position) {
    }

    public record UpdateTaskRequest(@NotBlank @Size(max = MAX_TITLE_LENGTH) String title,
                                    @NotNull @Pattern(regexp = STATUS_VALUES) String status,
                                    @NoSecrets String description,
                                    LocalDate dueDate, @NoSecrets String context, String aiToolUsed,
                                    @Pattern(regexp = TYPE_VALUES) String type, Long assigneeId,
                                    Long version) implements TaskFields {
    }

    public record CreateTaskRequest(@NotBlank @Size(max = MAX_TITLE_LENGTH) String title,
                                    @Pattern(regexp = STATUS_VALUES) String status, @NoSecrets String description,
                                    LocalDate dueDate, @NoSecrets String context, String aiToolUsed,
                                    @Pattern(regexp = TYPE_VALUES) String type, Long assigneeId) implements TaskFields {
    }

    public record MoveTaskRequest(@NotNull @Pattern(regexp = STATUS_VALUES) String status, Long beforeTaskId) {
    }
}
