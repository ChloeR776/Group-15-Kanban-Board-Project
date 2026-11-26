import {request} from "./boards.ts"
import type {Task, UpdateTaskRequest} from "../types/task.ts"

export function getTasks(boardId: number): Promise<Task[]> {
    return request(`/boards/${boardId}/tasks`);
}

export function updateTask(boardId: number, taskId: number, updateRequest: UpdateTaskRequest): Promise<Task> {
    return request(`/boards/${boardId}/tasks/${taskId}`, {
        method: "PUT",
        body: JSON.stringify(updateRequest),
    });
}