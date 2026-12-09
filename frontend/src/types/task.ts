type TaskStatus = 'to-do' | 'in-progress' | 'review' | 'done'

type TaskType = 'feature' | 'bug'

type AiTool = 'chatgpt' | 'claude' | 'cursor' | 'lovable' | 'replit' | 'other'

type Task = {
    id: number
    title: string
    status: TaskStatus
    description: string | null
    creationDate: string
    dueDate: string | null
    context: string | null
    aiToolUsed: AiTool | null
    type: TaskType
    assigneeId: number | null
    version: number
    aiContextUpdatedAt: string | null;
    position: number
}

export type UpdateTaskRequest = Omit<Task, 'id' | 'creationDate' | 'position'>
export type CreateTaskRequest = Pick<Task, 'title' | 'status'> & Partial<UpdateTaskRequest>
export type {Task, TaskStatus, TaskType, AiTool}