import type {Task} from "../../types/task.ts";
import {describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen} from "@testing-library/react";
import '@testing-library/jest-dom/vitest'
import TaskModal from "./TaskModal.tsx";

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
});