package com.team.kanban.task;

import com.team.kanban.task.TaskDtos.TaskResponse;
import com.team.kanban.task.TaskDtos.UpdateTaskRequest;
import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;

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

    @PUT
    @Path("/{taskId}")
    public TaskResponse updateTask(@PathParam("boardId") Long boardId, @PathParam("taskId") Long taskId, UpdateTaskRequest taskRequest) {
        Task updatedTask = taskService.updateTask(boardId, taskId, taskRequest);
        return mapTaskToDto(updatedTask);
    }

    private TaskResponse mapTaskToDto(Task task) {
        return new TaskResponse(task.id, task.title, task.status, task.description, task.creationDate, task.dueDate == null ? null : task.dueDate.toLocalDate(), task.context, task.aiToolUsed, task.type, task.assigneeId);
    }

}
