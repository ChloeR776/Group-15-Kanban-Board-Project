import type {Task, TaskType} from "../types/task.ts";

type TaskFilter = {
    owner: 'all' | 'unassigned' | number
    type: 'all' | TaskType
}

const NO_FILTER: TaskFilter = {owner: 'all', type: 'all'}

function matchesFilter(task: Task, filter: TaskFilter): boolean {
    const ownerMatches = filter.owner === 'all'
        || (filter.owner === 'unassigned' ? task.assigneeId === null : task.assigneeId === filter.owner)
    const typeMatches = filter.type === 'all' || task.type === filter.type
    return ownerMatches && typeMatches
}

function isFiltering(filter: TaskFilter): boolean {
    return filter.owner !== 'all' || filter.type !== 'all'
}

export {matchesFilter, isFiltering, NO_FILTER}
export type {TaskFilter}
