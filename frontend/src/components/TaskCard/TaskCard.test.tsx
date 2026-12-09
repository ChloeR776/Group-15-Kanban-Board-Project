import type {Task} from "../../types/task.ts";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import { fireEvent, render, screen} from "@testing-library/react";
import '@testing-library/jest-dom/vitest'
import TaskCard, {getInitials} from "./TaskCard.tsx";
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
    version: 0,
    aiContextUpdatedAt: null,
    position: 0

}

const testMember: BoardMember = {userId: 2, username: 'Bob Jones', email: 'bob@test.com', role: 'DEVELOPER'}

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
    it('should display the assignee name and initials', () => {
        // Given a task is assigned to Bob Jones
        // When the task card is displayed
        render(<TaskCard task={{...testTask, assigneeId: 2}} assignee={testMember} onSelect={() => {
        }}/>)
        // Then the card shows his name and the initials "BJ"
        expect(screen.getByText('Bob Jones')).toBeInTheDocument()
        expect(screen.getByText('BJ')).toBeInTheDocument()
    });

    it('should display Unassigned when no one is assigned', () => {
        // Given a task has no assignee
        // When the task card is displayed
        render(<TaskCard task={testTask} onSelect={() => {
        }}/>)
        // Then the card shows "Unassigned"
        expect(screen.getByText('Unassigned')).toBeInTheDocument()
    });

    it('should make initials from different name formats', () => {
        // Given names written in different ways
        // Then each gives up to two capital initials
        expect(getInitials('bob jones')).toBe('BJ')
        expect(getInitials('jane.smith@uni.ac.uk')).toBe('JS')
        expect(getInitials('alice')).toBe('A')
    });
})

describe('TaskCard due state', () => {
    beforeEach(() => {
        vi.useFakeTimers({toFake: ['Date']})
        vi.setSystemTime(new Date(2026, 11, 9, 12, 0))
    });

    afterEach(() => {
        vi.useRealTimers()
    });

    it('should mark an overdue task', () => {
        // Given a task that was due yesterday
        // When the task card is displayed
        render(<TaskCard task={{...testTask, dueDate: '2026-12-08'}} onSelect={() => {
        }}/>)
        // Then the card is coloured and labelled as overdue
        expect(screen.getByRole('article')).toHaveClass('task-card-overdue')
        expect(screen.getByText('Overdue')).toBeInTheDocument()
    });

    it('should mark a task due today', () => {
        // Given a task due today
        // When the task card is displayed
        render(<TaskCard task={{...testTask, dueDate: '2026-12-09'}} onSelect={() => {
        }}/>)
        // Then the card is coloured as due soon and labelled due today
        expect(screen.getByRole('article')).toHaveClass('task-card-due-soon')
        expect(screen.getByText('Due today')).toBeInTheDocument()
    });

    it('should leave an upcoming task uncoloured', () => {
        // Given a task due next week
        // When the task card is displayed
        render(<TaskCard task={{...testTask, dueDate: '2026-12-16'}} onSelect={() => {
        }}/>)
        // Then the card has the upcoming state and no warning label
        expect(screen.getByRole('article')).toHaveClass('task-card-upcoming')
        expect(screen.queryByText(/Overdue|Due today|Due tomorrow/)).not.toBeInTheDocument()
    });

    it('should mark a finished task as done even when past its due date', () => {
        // Given a task in Done that was due last week
        // When the task card is displayed
        render(<TaskCard task={{...testTask, status: 'done', dueDate: '2026-12-02'}} onSelect={() => {
        }}/>)
        // Then the card is coloured as done and not overdue
        expect(screen.getByRole('article')).toHaveClass('task-card-done')
        expect(screen.queryByText('Overdue')).not.toBeInTheDocument()
    });
})


describe('TaskCard dragging', () => {
    it('should show a drag handle when the card can be dragged', () => {
        render(<TaskCard task={testTask} draggable onSelect={() => {
        }}/>)
        expect(screen.getByTitle('Drag to move')).toBeInTheDocument()
        expect(screen.getByRole('article')).toHaveAttribute('draggable', 'true')
    });

    it('should not show a drag handle when the card cannot be dragged', () => {
        render(<TaskCard task={testTask} onSelect={() => {
        }}/>)
        expect(screen.queryByTitle('Drag to move')).not.toBeInTheDocument()
        expect(screen.getByRole('article')).toHaveAttribute('draggable', 'false')
    });
})
