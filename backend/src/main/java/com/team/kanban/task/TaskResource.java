package com.team.kanban.task;

import com.team.kanban.task.TaskDtos.TaskResponse;
import com.team.kanban.task.TaskDtos.UpdateTaskRequest;
import com.team.kanban.task.TaskDtos.CreateTaskRequest;
import com.team.kanban.task.TaskDtos.MoveTaskRequest;
import io.quarkus.security.Authenticated;
import io.smallrye.common.annotation.Blocking;
import io.smallrye.mutiny.Multi;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import org.jboss.resteasy.reactive.ResponseStatus;

import java.util.List;

@Path("/api/boards/{boardId}/tasks")
@Authenticated
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TaskResource {
    @Inject
    TaskService taskService;

    @GET
    public List<TaskResponse> getTasks(@PathParam("boardId") Long boardId) {
        List<Task> taskList = taskService.getTasksForBoard(boardId);
        return taskList.stream().map(this::mapTaskToDto).toList();
    }

    @GET
    @Path("/changes")
    @Produces(MediaType.SERVER_SENT_EVENTS)
    @Blocking
    public Multi<Long> getBoardChanges(@PathParam("boardId") Long boardId) {
        return taskService.getChangesForBoard(boardId);
    }

    @POST
    @ResponseStatus(201)
    public TaskResponse createTask(@PathParam("boardId") Long boardId, @Valid CreateTaskRequest taskRequest) {
        Task createdTask = taskService.createTask(boardId, taskRequest);
        return mapTaskToDto(createdTask);
    }

    @PUT
    @Path("/{taskId}")
    public TaskResponse updateTask(@PathParam("boardId") Long boardId, @PathParam("taskId") Long taskId, @Valid UpdateTaskRequest taskRequest) {
        Task updatedTask = taskService.updateTask(boardId, taskId, taskRequest);
        return mapTaskToDto(updatedTask);
    }

    @PUT
    @Path("/{taskId}/position")
    public List<TaskResponse> moveTask(@PathParam("boardId") Long boardId, @PathParam("taskId") Long taskId, @Valid @NotNull MoveTaskRequest moveRequest) {
        return taskService.moveTask(boardId, taskId, moveRequest).stream().map(this::mapTaskToDto).toList();
    }

    @DELETE
    @Path("/{taskId}")
    public void deleteTask(@PathParam("boardId") Long boardId, @PathParam("taskId") Long taskId) {
        taskService.deleteTask(boardId, taskId);
    }

    private TaskResponse mapTaskToDto(Task task) {
        return new TaskResponse(
                task.id,
                task.title,
                task.status,
                task.description,
                task.creationDate,
                task.dueDate == null ? null : task.dueDate.toLocalDate(),
                task.context, task.aiToolUsed,
                task.type, task.assigneeId,
                task.version,
                task.aiContextUpdatedAt,
                task.position
        );
    }

}
