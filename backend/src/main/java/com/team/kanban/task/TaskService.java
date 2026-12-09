package com.team.kanban.task;

import com.team.kanban.board.BoardAccess;
import com.team.kanban.board.BoardMember;
import com.team.kanban.board.BoardRole;
import com.team.kanban.common.ApiError;
import com.team.kanban.task.TaskDtos.UpdateTaskRequest;
import com.team.kanban.task.TaskDtos.CreateTaskRequest;
import com.team.kanban.task.TaskDtos.TaskFields;
import com.team.kanban.task.TaskDtos.MoveTaskRequest;

import io.quarkus.panache.common.Sort;

import io.smallrye.mutiny.Multi;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.core.Response;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@ApplicationScoped
public class TaskService {

    private static final String DEFAULT_STATUS = "to-do";
    private static final Sort COLUMN_ORDER = Sort.by("position").and("id");

    @Inject
    BoardAccess boardAccess;
    @Inject
    TaskEvents taskEvents;
    @Inject
    Event<TaskChangedEvent> taskChangedEvent;

    public List<Task> getTasksForBoard(Long boardId) {
        boardAccess.require(boardId, BoardRole.GUEST);
        return Task.list("boardId", COLUMN_ORDER, boardId);
    }

    public Multi<Long> getChangesForBoard(Long boardId) {
        boardAccess.require(boardId, BoardRole.GUEST);
        return taskEvents.getChangesForBoard(boardId);
    }

    @Transactional
    public Task createTask(Long boardId, CreateTaskRequest taskRequest) {
        boardAccess.require(boardId, BoardRole.DEVELOPER);
        validateAssignee(boardId, taskRequest.assigneeId());
        Task createdTask = new Task();
        createdTask.boardId = boardId;
        applyFields(createdTask, taskRequest);
        if (createdTask.status == null) {
            createdTask.status = DEFAULT_STATUS;
        }
        createdTask.position = nextPosition(boardId, createdTask.status);
        if (hasAiContext(createdTask)) {
            createdTask.aiContextUpdatedAt = now();
        }
        createdTask.persist();
        taskChangedEvent.fire(new TaskChangedEvent(boardId));
        return createdTask;
    }

    @Transactional
    public Task updateTask(Long boardId, Long taskId, UpdateTaskRequest taskRequest) {
        Task taskToUpdate = getTaskOnBoard(boardId, taskId);
        checkVersion(taskToUpdate, taskRequest);
        if (!Objects.equals(taskToUpdate.assigneeId, taskRequest.assigneeId())) {
            validateAssignee(boardId, taskRequest.assigneeId());
        }

        boolean aiContextChanged =
                !Objects.equals(blankToNull(taskToUpdate.context), blankToNull(taskRequest.context()))
                        || !Objects.equals(blankToNull(taskToUpdate.aiToolUsed), blankToNull(taskRequest.aiToolUsed()));


        int position = Objects.equals(taskToUpdate.status, taskRequest.status())
                ? taskToUpdate.position
                : nextPosition(boardId, taskRequest.status());
        Task updatedTask = applyFields(taskToUpdate, taskRequest);
        updatedTask.position = position;
        taskChangedEvent.fire(new TaskChangedEvent(boardId));

        if (aiContextChanged) {
            // clearing both fields clears the timestamp too
            taskToUpdate.aiContextUpdatedAt = hasAiContext(taskToUpdate) ? now() : null;
        }
        return updatedTask;
    }


    @Transactional
    public List<Task> moveTask(Long boardId, Long taskId, MoveTaskRequest moveRequest) {
        Task movedTask = getTaskOnBoard(boardId, taskId);
        List<Long> columnOrder = new ArrayList<>(Task.<Task>list("boardId = ?1 and status = ?2 and id <> ?3",
                        COLUMN_ORDER, boardId, moveRequest.status(), taskId)
                .stream().map(task -> task.id).toList());

        int insertAt = columnOrder.size();
        if (moveRequest.beforeTaskId() != null) {
            insertAt = columnOrder.indexOf(moveRequest.beforeTaskId());
            if (insertAt < 0) {
                throw ApiError.of(Response.Status.BAD_REQUEST, "The task to place it before isn't in that column.");
            }
        }
        columnOrder.add(insertAt, taskId);

        if (!Objects.equals(movedTask.status, moveRequest.status())) {
            Task.update("status = ?1, version = version + 1 where id = ?2", moveRequest.status(), taskId);
        }
        for (int position = 0; position < columnOrder.size(); position++) {
            Task.update("position = ?1 where id = ?2", position, columnOrder.get(position));
        }
        Task.getEntityManager().clear();
        taskChangedEvent.fire(new TaskChangedEvent(boardId));
        return Task.list("boardId", COLUMN_ORDER, boardId);
    }

    private static int nextPosition(Long boardId, String status) {
        Integer highest = Task.getEntityManager()
                .createQuery("select max(t.position) from Task t where t.boardId = ?1 and t.status = ?2", Integer.class)
                .setParameter(1, boardId)
                .setParameter(2, status)
                .getSingleResult();
        return highest == null ? 0 : highest + 1;
    }

    private static boolean hasAiContext(Task task) {
        return blankToNull(task.context) != null || blankToNull(task.aiToolUsed) != null;
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    @Transactional
    public void deleteTask(Long boardId, Long taskId) {
        Task taskToDelete = getTaskOnBoard(boardId, taskId);
        taskToDelete.delete();
        taskChangedEvent.fire(new TaskChangedEvent(boardId));
    }

    private static LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.SECONDS);
    }

    private Task applyFields(Task task, TaskFields taskRequest) {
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

    private void checkVersion(Task task, UpdateTaskRequest taskRequest) {
        if (!Objects.equals(task.version, taskRequest.version())) {
            throw ApiError.of(Response.Status.CONFLICT, "This task has been updated while you were editing. Please refresh and try again.");
        }
    }

    private void validateAssignee(Long boardId, Long assigneeId) {
        if (assigneeId == null) {
            return;
        }
        if (BoardMember.findMember(boardId, assigneeId).isEmpty()) {
            throw ApiError.of(Response.Status.BAD_REQUEST, "The assignee must be a member of this board.");

        }
    }
}
