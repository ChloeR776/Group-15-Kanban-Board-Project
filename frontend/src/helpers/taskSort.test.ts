import {describe, expect, it} from "vitest";
import {applyMove, isSamePlace, sortTasks} from "./taskSort.ts";
import type {Task} from "../types/task.ts";

const baseTask: Task = {
    id: 1,
    title: 'Task',
    status: 'to-do',
    creationDate: '2026-12-01T10:00:00',
    type: 'feature',
    description: null,
    dueDate: null,
    context: null,
    aiToolUsed: null,
    assigneeId: null,
    version: 0,
    aiContextUpdatedAt: null,
    position: 0
}

const first = {...baseTask, id: 1, position: 0, dueDate: '2026-12-20', creationDate: '2026-12-01T10:00:00'}
const second = {...baseTask, id: 2, position: 1, dueDate: null, creationDate: '2026-12-03T10:00:00'}
const third = {...baseTask, id: 3, position: 2, dueDate: '2026-12-10', creationDate: '2026-12-02T10:00:00'}
const reviewing = {...baseTask, id: 4, status: 'review' as const, position: 0}
const tasks = [third, first, second, reviewing]

function ids(list: Task[]) {
    return list.map(task => task.id)
}

describe('sortTasks', () => {
    it('should sort by custom order', () => {
        expect(ids(sortTasks([third, first, second], 'custom'))).toEqual([1, 2, 3])
    });

    it('should sort by soonest due date with undated tasks last', () => {
        expect(ids(sortTasks([first, second, third], 'due-date'))).toEqual([3, 1, 2])
    });

    it('should sort by newest added first', () => {
        expect(ids(sortTasks([first, second, third], 'date-added'))).toEqual([2, 3, 1])
    });

    it('should not change the list it was given', () => {
        const unsorted = [third, first, second]
        sortTasks(unsorted, 'custom')
        expect(ids(unsorted)).toEqual([3, 1, 2])
    });
});

describe('applyMove', () => {
    function column(list: Task[], status: Task['status']) {
        return ids(sortTasks(list.filter(task => task.status === status), 'custom'))
    }

    it('should place a task before another in the same column', () => {
        const moved = applyMove(tasks, 3, 'to-do', 1)
        expect(column(moved, 'to-do')).toEqual([3, 1, 2])
    });

    it('should place a task at the end of another column', () => {
        const moved = applyMove(tasks, 1, 'review', null)
        expect(column(moved, 'review')).toEqual([4, 1])
        expect(column(moved, 'to-do')).toEqual([2, 3])
        expect(moved.find(task => task.id === 1)?.status).toBe('review')
    });
});

describe('isSamePlace', () => {
    it('should spot a drop that would not change anything', () => {
        expect(isSamePlace(tasks, 1, 'to-do', 1)).toBe(true)
        expect(isSamePlace(tasks, 1, 'to-do', 2)).toBe(true)
        expect(isSamePlace(tasks, 3, 'to-do', null)).toBe(true)
    });

    it('should spot a real move', () => {
        expect(isSamePlace(tasks, 1, 'to-do', 3)).toBe(false)
        expect(isSamePlace(tasks, 1, 'to-do', null)).toBe(false)
        expect(isSamePlace(tasks, 1, 'review', null)).toBe(false)
    });
});
