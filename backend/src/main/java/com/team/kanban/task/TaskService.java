package com.team.kanban.task;

import com.team.kanban.board.BoardAccess;
import com.team.kanban.board.BoardRole;
import com.team.kanban.common.ApiError;
import com.team.kanban.task.TaskDtos.UpdateTaskRequest;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.core.Response;


import java.util.List;
import java.util.Objects;

@ApplicationScoped
public class TaskService {
    @Inject
    BoardAccess boardAccess;

    public List<Task> getTasksForBoard(Long boardId) {
        boardAccess.require(boardId, BoardRole.GUEST);
        return Task.list("boardId", boardId);
    }

    @Transactional
    public Task updateTask(Long boardId, Long taskId, UpdateTaskRequest taskRequest) {
        Task taskToUpdate = getTaskOnBoard(boardId, taskId);
        validateTitle(taskRequest.title());
        return applyUpdate(taskToUpdate, taskRequest);
    }

    private Task applyUpdate(Task task, UpdateTaskRequest taskRequest) {
        task.title = taskRequest.title();
        task.status = taskRequest.status();
        task.description = taskRequest.description();
        task.dueDate = taskRequest.dueDate() == null ? null : taskRequest.dueDate().atStartOfDay();
        task.context = taskRequest.context();
        task.aiToolUsed = taskRequest.aiToolUsed();
        task.type = taskRequest.type();
        task.assigneeId = taskRequest.assigneeId();
        return task;
    }

    private Task getTaskOnBoard(Long boardId, Long taskId) {
        boardAccess.require(boardId, BoardRole.DEVELOPER);
        Task task = Task.findById(taskId);
        if (task == null || !Objects.equals(task.boardId, boardId)) {
            throw ApiError.of(Response.Status.NOT_FOUND, "Task not found");
        }
        return task;
    }

    private void validateTitle(String title) {
        if (title == null || title.isBlank() || title.length() > 50) {
            throw ApiError.of(Response.Status.BAD_REQUEST, "Task requires a valid Title.");
        }
    }
}
