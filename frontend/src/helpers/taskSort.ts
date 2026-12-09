import type {Task, TaskStatus} from "../types/task.ts";

type TaskSort = 'custom' | 'due-date' | 'date-added'

const SORT_OPTIONS: { value: TaskSort; label: string }[] = [
    {value: 'custom', label: 'Custom order'},
    {value: 'due-date', label: 'Due date'},
    {value: 'date-added', label: 'Date added'}
]

function compareByPosition(first: Task, second: Task): number {
    return first.position - second.position || first.id - second.id
}

function compareByDueDate(first: Task, second: Task): number {
    if (first.dueDate === second.dueDate) {
        return compareByPosition(first, second)
    }
    if (first.dueDate === null) {
        return 1
    }
    if (second.dueDate === null) {
        return -1
    }
    return first.dueDate.localeCompare(second.dueDate)
}

function compareByDateAdded(first: Task, second: Task): number {
    return second.creationDate.localeCompare(first.creationDate) || second.id - first.id
}

const COMPARERS: Record<TaskSort, (first: Task, second: Task) => number> = {
    'custom': compareByPosition,
    'due-date': compareByDueDate,
    'date-added': compareByDateAdded
}

function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
    return [...tasks].sort(COMPARERS[sort])
}

function applyMove(tasks: Task[], taskId: number, status: TaskStatus, beforeTaskId: number | null): Task[] {
    const movedTask = tasks.find(task => task.id === taskId)
    if (!movedTask) {
        return tasks
    }
    const column = sortTasks(tasks.filter(task => task.status === status && task.id !== taskId), 'custom')
    const insertAt = beforeTaskId === null ? -1 : column.findIndex(task => task.id === beforeTaskId)
    column.splice(insertAt < 0 ? column.length : insertAt, 0, movedTask)
    const newPositions = new Map(column.map((task, position) => [task.id, position]))
    return tasks.map(task => {
        const position = newPositions.get(task.id)
        return position === undefined ? task : {...task, status, position}
    })
}

function isSamePlace(tasks: Task[], taskId: number, status: TaskStatus, beforeTaskId: number | null): boolean {
    const movedTask = tasks.find(task => task.id === taskId)
    if (!movedTask || movedTask.status !== status) {
        return false
    }
    if (beforeTaskId === taskId) {
        return true
    }
    const column = sortTasks(tasks.filter(task => task.status === status), 'custom')
    const nextTask = column[column.findIndex(task => task.id === taskId) + 1]
    return (nextTask?.id ?? null) === beforeTaskId
}

export {SORT_OPTIONS, sortTasks, applyMove, isSamePlace}
export type {TaskSort}
