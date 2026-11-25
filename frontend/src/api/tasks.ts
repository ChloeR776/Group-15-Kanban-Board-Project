import {request} from "./boards.ts"
import type {Task} from "../types/task.ts"


export function getTasks(boardId: number): Promise<Task[]> {
    return request(`/boards/${boardId}/tasks`);
}