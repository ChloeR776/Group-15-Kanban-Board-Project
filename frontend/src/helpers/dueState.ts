import type {Task} from "../types/task.ts";

type DueState = 'overdue' | 'due-soon' | 'upcoming' | 'done'

function toDateKey(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${date.getFullYear()}-${month}-${day}`
}

function getDueState(task: Pick<Task, 'status' | 'dueDate'>, now: Date = new Date()): DueState | null {
    if (task.status === 'done') {
        return 'done'
    }
    if (!task.dueDate) {
        return null
    }
    const dueDay = task.dueDate.slice(0, 10)
    const today = toDateKey(now)
    const tomorrow = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
    if (dueDay < today) {
        return 'overdue'
    }
    if (dueDay <= tomorrow) {
        return 'due-soon'
    }
    return 'upcoming'
}

function getDueLabel(task: Pick<Task, 'status' | 'dueDate'>, now: Date = new Date()): string | null {
    const state = getDueState(task, now)
    if (state === 'overdue') {
        return 'Overdue'
    }
    if (state === 'due-soon') {
        return task.dueDate!.slice(0, 10) === toDateKey(now) ? 'Due today' : 'Due tomorrow'
    }
    return null
}

export {getDueState, getDueLabel}
export type {DueState}
