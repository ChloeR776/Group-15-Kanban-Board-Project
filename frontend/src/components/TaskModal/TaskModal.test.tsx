import type {Task} from "../../types/task.ts";
import {describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen} from "@testing-library/react";
import '@testing-library/jest-dom/vitest'
import TaskModal from "./TaskModal.tsx";
import type {BoardMember} from "../../api/boards.ts";

const testTask: Task = {
    id: 1,
    title: 'Task 1',
    status: 'to-do',
    creationDate: '2026-11-18T21:15:37+00:00',
    type: 'feature',
    description: null,
    dueDate: null,
    context: null,
    aiToolUsed: null,
    assigneeId: null,
    version: 0

}

const testMembers: BoardMember[] = [
    {userId: 1, username: 'Alice Smith', email: 'alice@test.com', role: 'OWNER'},
    {userId: 2, username: 'Bob Jones', email: 'bob@test.com', role: 'DEVELOPER'},
]

describe('TaskModal', () => {
    it('should display the task details', () => {
        // Given there is a task titled "Task 1" created on 18th of November 2026
        // When the task modal is displayed
        render(<TaskModal task={testTask} onClose={() => {
        }} onSave={() => {
        }}/>)
        // Then the modal displays the task title and creation date
        expect(screen.getByLabelText(/Title/)).toHaveValue('Task 1')
        expect(screen.getByText(/18 Nov 2026/)).toBeInTheDocument()
    });
    it('should save the updated task', () => {
        // Given there is a task titled "Old title" with a blank description
        const onSave = vi.fn()
        render(<TaskModal task={{...testTask, title: 'Old title', description: null}} onClose={() => {
        }} onSave={onSave}/>)
        // When the user changes the title, adds a description and clicks Save
        fireEvent.change(screen.getByLabelText(/Title/), {target: {value: 'New title'}})
        fireEvent.change(screen.getByLabelText('Description'), {target: {value: 'Added description'}})
        fireEvent.click(screen.getByRole('button', {name: 'Save'}))
        // Then the updated task is saved with new details
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
            title: 'New title',
            description: 'Added description'
        }))
    });

    it('should save the updated task', () => {
        // Given there is a task titled "Old title" with a blank description
        const onSave = vi.fn()
        render(<TaskModal task={{...testTask, title: 'Old title', description: null}} onClose={() => {
        }} onSave={onSave}/>)
        // When the user changes the title, adds a description and clicks Save
        fireEvent.change(screen.getByLabelText(/Title/), {target: {value: 'New title'}})
        fireEvent.change(screen.getByLabelText('Description'), {target: {value: 'Added description'}})
        fireEvent.click(screen.getByRole('button', {name: 'Save'}))
        // Then the updated task is saved with new details and the version it was loaded at
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
            title: 'New title',
            description: 'Added description',
            version: 0
        }))
    });
    it('should show an empty form in create mode', () => {
        // Given there is no existing task and the new task should start in Review
        // When the task modal is displayed
        render(<TaskModal initialStatus="review" onClose={() => {
        }} onSave={() => {
        }}/>)
        // Then it shows the Add task heading, no Delete button, and the status is pre-selected
        expect(screen.getByRole('heading', {name: 'Add task'})).toBeInTheDocument()
        expect(screen.queryByRole('button', {name: 'Delete task'})).not.toBeInTheDocument()
        expect(screen.getByLabelText('Status')).toHaveValue('review')
    });
    it('should list the board members in the hand off dropdown', () => {
        // Given the board has two members
        // When the task modal is displayed
        render(<TaskModal task={testTask} members={testMembers} onClose={() => {
        }} onSave={vi.fn()}/>)
        // Then the dropdown shows Unassigned and both members
        const options = screen.getAllByRole('option', {name: /Unassigned|Alice|Bob/})
        expect(options.map(option => option.textContent)).toEqual(['Unassigned', 'Alice Smith', 'Bob Jones'])
    });

    it('should select the current assignee by default', () => {
        // Given a task is assigned to Bob
        // When the task modal is displayed
        render(<TaskModal task={{...testTask, assigneeId: 2}} members={testMembers} onClose={() => {
        }} onSave={vi.fn()}/>)
        // Then Bob is already selected
        expect(screen.getByLabelText('Hand off to...')).toHaveValue('2')
    });

    it('should save the new assignee', () => {
        // Given an unassigned task
        const onSave = vi.fn()
        render(<TaskModal task={testTask} members={testMembers} onClose={() => {
        }} onSave={onSave}/>)
        // When the user hands it off to Alice and clicks Save
        fireEvent.change(screen.getByLabelText('Hand off to...'), {target: {value: '1'}})
        fireEvent.click(screen.getByRole('button', {name: 'Save'}))
        // Then the task is saved with Alice as the assignee
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({assigneeId: 1}))
    });

    it('should save no assignee when Unassigned is picked', () => {
        // Given a task assigned to Bob
        const onSave = vi.fn()
        render(<TaskModal task={{...testTask, assigneeId: 2}} members={testMembers} onClose={() => {
        }} onSave={onSave}/>)
        // When the user picks Unassigned and clicks Save
        fireEvent.change(screen.getByLabelText('Hand off to...'), {target: {value: ''}})
        fireEvent.click(screen.getByRole('button', {name: 'Save'}))
        // Then the task is saved with no assignee
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({assigneeId: null}))
    });
});