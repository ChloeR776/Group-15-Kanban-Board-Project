import {request} from "./boards.ts"
import type {Task, TaskStatus, UpdateTaskRequest, CreateTaskRequest} from "../types/task.ts"

export function getTasks(boardId: number): Promise<Task[]> {
    return request(`/boards/${boardId}/tasks`);
}

export function updateTask(boardId: number, taskId: number, updateRequest: UpdateTaskRequest): Promise<Task> {
    return request(`/boards/${boardId}/tasks/${taskId}`, {
        method: "PUT",
        body: JSON.stringify(updateRequest),
    });
}

export function createTask(boardId: number, createRequest: CreateTaskRequest): Promise<Task> {
    return request(`/boards/${boardId}/tasks`, {
        method: "POST",
        body: JSON.stringify(createRequest),
    });
}

export function deleteTask(boardId: number, taskId: number): Promise<void> {
    return request(`/boards/${boardId}/tasks/${taskId}`, {
        method: "DELETE"
    });
}

export function moveTask(boardId: number, taskId: number, status: TaskStatus, beforeTaskId: number | null): Promise<Task[]> {
    return request(`/boards/${boardId}/tasks/${taskId}/position`, {
        method: "PUT",
        body: JSON.stringify({status, beforeTaskId}),
    });
}
