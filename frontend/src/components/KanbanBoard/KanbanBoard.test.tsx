import {beforeEach, describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen, within} from "@testing-library/react";
import '@testing-library/jest-dom/vitest'
import KanbanBoard from "./KanbanBoard.tsx";
import {getTasks} from "../../api/tasks.ts";
import {getMembers} from "../../api/boards.ts";
import type {Task} from "../../types/task.ts";

vi.mock("../../api/tasks.ts", () => ({
    getTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
}))

vi.mock("../../api/boards.ts", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../../api/boards.ts")>()),
    getMembers: vi.fn(),
}))

class FakeEventSource {
    onmessage: (() => void) | null = null
    close() {
    }
}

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
    aiContextUpdatedAt: null
}

const testTasks: Task[] = [
    {...baseTask, id: 1, title: 'Write tests', status: 'to-do'},
    {...baseTask, id: 2, title: 'Ship it', status: 'done'},
]

function column(name: string) {
    return screen.getByRole('region', {name})
}

describe('KanbanBoard', () => {
    beforeEach(() => {
        localStorage.clear()
        vi.stubGlobal('EventSource', FakeEventSource)
        vi.mocked(getTasks).mockResolvedValue(testTasks)
        vi.mocked(getMembers).mockResolvedValue([])
    });

    it('should collapse and expand the Done column', async () => {
        // Given a board with a finished task
        render(<KanbanBoard boardId={1}/>)
        expect(await screen.findByText('Ship it')).toBeInTheDocument()
        // When the user collapses the Done column
        fireEvent.click(screen.getByRole('button', {name: 'Collapse Done column'}))
        // Then its tasks are hidden but the count still shows
        expect(screen.queryByText('Ship it')).not.toBeInTheDocument()
        expect(within(column('Done')).getByText('1')).toBeInTheDocument()
        // When the user expands it again
        fireEvent.click(screen.getByRole('button', {name: 'Expand Done column'}))
        // Then its tasks show again
        expect(screen.getByText('Ship it')).toBeInTheDocument()
    });

    it('should only let the Done column collapse', async () => {
        // Given a board
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('Write tests')
        // Then only one collapse button is shown, for Done
        expect(screen.getAllByRole('button', {name: /Collapse/})).toHaveLength(1)
        expect(within(column('To Do')).queryByRole('button', {name: /Collapse/})).not.toBeInTheDocument()
    });

    it('should remember a collapsed Done column', async () => {
        // Given the user collapsed the Done column earlier
        localStorage.setItem('doneColumnCollapsed', 'true')
        // When the board is opened
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('Write tests')
        // Then the Done column starts collapsed
        expect(screen.queryByText('Ship it')).not.toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Expand Done column'})).toHaveAttribute('aria-expanded', 'false')
    });
});
