package com.team.kanban.task;

import io.quarkus.security.Authenticated;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import com.team.kanban.task.TaskDtos.TaskResponse;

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

    private TaskResponse mapTaskToDto(Task task) {
        return new TaskResponse(task.id, task.title, task.status, task.description, task.creationDate, task.dueDate == null ? null : task.dueDate.toLocalDate(),
                task.context, task.aiToolUsed, task.type, task.assigneeId);
    }
}
