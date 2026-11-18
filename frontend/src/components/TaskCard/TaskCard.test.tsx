import type {Task} from "../../types/task.ts";
import {afterEach, describe, expect, it, vi} from "vitest";
import {cleanup, fireEvent, render, screen} from "@testing-library/react";
import TaskCard from "./TaskCard.tsx";
import '@testing-library/jest-dom/vitest'

afterEach(cleanup)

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
    assigneeId: null

}

describe('TaskCard', () => {
    it('should display the task title', () => {
            // Given there is a task titled "Task 1"
            // When the task card is displayed
            render(<TaskCard task={testTask} onSelect={() => {
            }}/>)
            // Then the task card should display "Task 1"
            expect(screen.getByText('Task 1')).toBeInTheDocument()
        },
    );

    it('should display the task due date', () => {
        // Given there is a task due on November 19
        // When the task card is displayed
        render(<TaskCard task={{...testTask, dueDate: '2026-11-19'}} onSelect={() => {
        }}/>)
        // Then the task card should display "Due 19 Nov".
        expect(screen.getByText('Due 19 Nov')).toBeInTheDocument()
    });

    it('should not display a task due date', () => {
        // Given that a task does not have a due date
        // When the task card is displayed
        render(<TaskCard task={{...testTask, dueDate: null}} onSelect={() => {
        }}/>)
        // Then the task card should not display a due date
        expect(screen.queryByText(/Due/)).not.toBeInTheDocument()
    });

    it('should call onSelect when clicked', () => {
        // Given there is a task card displayed on the Kanban board
        const onSelect = vi.fn()
        render(<TaskCard task={testTask} onSelect={onSelect}/>)
        // When the task card is clicked
        fireEvent.click(screen.getByRole('button', {name: 'Task 1'}))
        // Then onSelect should be called
        expect(onSelect).toHaveBeenCalled()
    });
})