import {describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen} from "@testing-library/react";
import '@testing-library/jest-dom/vitest'
import BoardFilter from "./BoardFilter.tsx";
import {matchesFilter, NO_FILTER} from "../../helpers/taskFilter.ts";
import type {Task} from "../../types/task.ts";
import type {BoardMember} from "../../api/boards.ts";

const testTask: Task = {
    id: 1,
    title: 'Task',
    status: 'to-do',
    creationDate: '2026-12-01T10:00:00',
    type: 'feature',
    description: null,
    dueDate: null,
    context: null,
    aiToolUsed: null,
    assigneeId: 2,
    version: 0,
    aiContextUpdatedAt: null,
    position: 0
}

const testMembers: BoardMember[] = [
    {userId: 1, username: 'Alice Smith', email: 'alice@test.com', role: 'OWNER'},
    {userId: 2, username: 'Bob Jones', email: 'bob@test.com', role: 'DEVELOPER'},
]

describe('matchesFilter', () => {
    it('should match every task when nothing is filtered', () => {
        expect(matchesFilter(testTask, NO_FILTER)).toBe(true)
    });

    it('should match tasks owned by the chosen member', () => {
        expect(matchesFilter(testTask, {owner: 2, type: 'all'})).toBe(true)
        expect(matchesFilter(testTask, {owner: 1, type: 'all'})).toBe(false)
    });

    it('should match unassigned tasks', () => {
        expect(matchesFilter({...testTask, assigneeId: null}, {owner: 'unassigned', type: 'all'})).toBe(true)
        expect(matchesFilter(testTask, {owner: 'unassigned', type: 'all'})).toBe(false)
    });

    it('should match by type', () => {
        expect(matchesFilter(testTask, {owner: 'all', type: 'feature'})).toBe(true)
        expect(matchesFilter(testTask, {owner: 'all', type: 'bug'})).toBe(false)
    });

    it('should need both owner and type to match', () => {
        expect(matchesFilter(testTask, {owner: 2, type: 'bug'})).toBe(false)
        expect(matchesFilter(testTask, {owner: 2, type: 'feature'})).toBe(true)
    });
});

describe('BoardFilter', () => {
    it('should list each board member as an owner', () => {
        // Given a board with Alice and Bob
        // When the filter is displayed
        render(<BoardFilter filter={NO_FILTER} members={testMembers} onChange={() => {
        }}/>)
        // Then both can be picked as the owner
        expect(screen.getByRole('option', {name: 'Alice Smith'})).toBeInTheDocument()
        expect(screen.getByRole('option', {name: 'Bob Jones'})).toBeInTheDocument()
    });

    it('should pass the chosen owner as a member id', () => {
        // Given the filter
        const onChange = vi.fn()
        render(<BoardFilter filter={NO_FILTER} members={testMembers} onChange={onChange}/>)
        // When the user picks Bob
        fireEvent.change(screen.getByLabelText('Owner'), {target: {value: '2'}})
        // Then the filter changes to Bob's tasks
        expect(onChange).toHaveBeenCalledWith({owner: 2, type: 'all'})
    });

    it('should clear the filters', () => {
        // Given the board is filtered to bugs
        const onChange = vi.fn()
        render(<BoardFilter filter={{owner: 'all', type: 'bug'}} members={testMembers} onChange={onChange}/>)
        // When the user clicks Clear filters
        fireEvent.click(screen.getByRole('button', {name: 'Clear filters'}))
        // Then nothing is filtered
        expect(onChange).toHaveBeenCalledWith(NO_FILTER)
    });

    it('should hide Clear filters when nothing is filtered', () => {
        render(<BoardFilter filter={NO_FILTER} members={testMembers} onChange={() => {
        }}/>)
        expect(screen.queryByRole('button', {name: 'Clear filters'})).not.toBeInTheDocument()
    });
});
