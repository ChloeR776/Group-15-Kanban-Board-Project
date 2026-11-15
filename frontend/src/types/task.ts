type TaskStatus = 'to-do' | 'in-progress' | 'review' | 'done'

type Task = {
    id: number
    title: string
    status: TaskStatus
}
export type {Task, TaskStatus}