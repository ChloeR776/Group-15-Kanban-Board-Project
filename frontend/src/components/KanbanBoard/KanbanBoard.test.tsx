import {beforeEach, describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen, within} from "@testing-library/react";
import '@testing-library/jest-dom/vitest'
import KanbanBoard from "./KanbanBoard.tsx";
import {getTasks, moveTask, updateTask} from "../../api/tasks.ts";
import {ApiError, getMembers} from "../../api/boards.ts";
import type {Task} from "../../types/task.ts";

vi.mock("../../api/tasks.ts", () => ({
    getTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    moveTask: vi.fn(),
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
    aiContextUpdatedAt: null,
    position: 0
}

const testTasks: Task[] = [
    {...baseTask, id: 1, title: 'Write tests', status: 'to-do'},
    {...baseTask, id: 2, title: 'Ship it', status: 'done'},
]

class FakeDataTransfer {
    data = new Map<string, string>()
    dropEffect = "none"
    effectAllowed = "all"

    get types() {
        return [...this.data.keys()]
    }

    setData(type: string, value: string) {
        this.data.set(type, value)
    }

    getData(type: string) {
        return this.data.get(type) ?? ""
    }
}

function card(title: string) {
    return screen.getByText(title).closest("article")!
}

function dragTask(title: string, columnName: string) {
    const dataTransfer = new FakeDataTransfer()
    fireEvent.dragStart(card(title), {dataTransfer})
    fireEvent.dragOver(column(columnName), {dataTransfer})
    fireEvent.drop(column(columnName), {dataTransfer})
    fireEvent.dragEnd(card(title), {dataTransfer})
}

function column(name: string) {
    return screen.getByRole('region', {name})
}

describe('KanbanBoard', () => {
    beforeEach(() => {
        vi.clearAllMocks()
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
        localStorage.setItem('doneColumnCollapsed:7:1', 'true')
        // When the board is opened
        render(<KanbanBoard boardId={1} currentUserId={7}/>)
        await screen.findByText('Write tests')
        // Then the Done column starts collapsed
        expect(screen.queryByText('Ship it')).not.toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Expand Done column'})).toHaveAttribute('aria-expanded', 'false')
    });

    it('should only collapse the Done column for the user who collapsed it', async () => {
        // Given one user collapses the Done column
        const {unmount} = render(<KanbanBoard boardId={1} currentUserId={7}/>)
        await screen.findByText('Ship it')
        fireEvent.click(screen.getByRole('button', {name: 'Collapse Done column'}))
        unmount()
        // When a different user opens the same board in the same browser
        render(<KanbanBoard boardId={1} currentUserId={8}/>)
        // Then their Done column is still expanded
        expect(await screen.findByText('Ship it')).toBeInTheDocument()
    });

    it('should remember the Done column separately for each board', async () => {
        // Given a user collapsed the Done column on another board
        localStorage.setItem('doneColumnCollapsed:7:2', 'true')
        // When they open board 1
        render(<KanbanBoard boardId={1} currentUserId={7}/>)
        // Then its Done column is expanded
        expect(await screen.findByText('Ship it')).toBeInTheDocument()
    });

    it('should filter the board by owner and type', async () => {
        // Given a board with tasks for different owners and types
        vi.mocked(getMembers).mockResolvedValue([
            {userId: 1, username: 'Alice Smith', email: 'alice@test.com', role: 'OWNER'},
            {userId: 2, username: 'Bob Jones', email: 'bob@test.com', role: 'DEVELOPER'},
        ])
        vi.mocked(getTasks).mockResolvedValue([
            {...baseTask, id: 1, title: 'Alice feature', assigneeId: 1, type: 'feature'},
            {...baseTask, id: 2, title: 'Alice bug', assigneeId: 1, type: 'bug'},
            {...baseTask, id: 3, title: 'Bob bug', assigneeId: 2, type: 'bug', status: 'review'},
        ])
        render(<KanbanBoard boardId={1}/>)
        await screen.findByRole('option', {name: 'Alice Smith'})
        // When the user filters to Alice's bugs
        fireEvent.change(screen.getByLabelText('Owner'), {target: {value: '1'}})
        fireEvent.change(screen.getByLabelText('Type'), {target: {value: 'bug'}})
        // Then only Alice's bug shows and the counts match
        expect(screen.getByText('Alice bug')).toBeInTheDocument()
        expect(screen.queryByText('Alice feature')).not.toBeInTheDocument()
        expect(screen.queryByText('Bob bug')).not.toBeInTheDocument()
        expect(within(column('Review')).getByText('0')).toBeInTheDocument()
        // When the user clears the filters
        fireEvent.click(screen.getByRole('button', {name: 'Clear filters'}))
        // Then every task shows again
        expect(screen.getByText('Alice feature')).toBeInTheDocument()
        expect(screen.getByText('Bob bug')).toBeInTheDocument()
    });

    it('should move a dragged task to the new column and save it', async () => {
        // Given a board with a task in To Do
        vi.mocked(moveTask).mockImplementation((_boardId, taskId, status) =>
            Promise.resolve(testTasks.map(task => task.id === taskId ? {...task, status, version: 1} : task)))
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('Write tests')
        // When the user drags it to In Progress
        dragTask('Write tests', 'In Progress')
        // Then it shows in In Progress straight away, is saved and a confirmation shows
        expect(within(column('In Progress')).getByText('Write tests')).toBeInTheDocument()
        expect(moveTask).toHaveBeenCalledWith(1, 1, 'in-progress', null)
        expect(await screen.findByRole('status')).toHaveTextContent('Moved to In Progress')
    });

    it('should move the task back and show an error when saving fails', async () => {
        // Given saving will fail
        vi.mocked(moveTask).mockRejectedValue(new ApiError('Server error', 500))
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('Write tests')
        // When the user drags a task to Review
        dragTask('Write tests', 'Review')
        // Then the task goes back to To Do and an error shows
        expect(await screen.findByRole('alert')).toHaveTextContent("The task wasn't moved")
        expect(within(column('To Do')).getByText('Write tests')).toBeInTheDocument()
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    });

    it('should do nothing when a task is dropped in its own column', async () => {
        // Given a board with a task in To Do
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('Write tests')
        // When the user drops it back into To Do
        dragTask('Write tests', 'To Do')
        // Then nothing is saved and no message shows
        expect(moveTask).not.toHaveBeenCalled()
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    });

    it('should highlight the column a task is dragged over', async () => {
        // Given a board
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('Write tests')
        // When the user drags a task over Review
        const dataTransfer = new FakeDataTransfer()
        fireEvent.dragStart(card('Write tests'), {dataTransfer})
        const accepted = !fireEvent.dragEnter(column('Review'), {dataTransfer})
        fireEvent.dragOver(column('Review'), {dataTransfer})
        // Then Review accepts the drag and is highlighted, and To Do is not
        expect(accepted).toBe(true)
        expect(column('Review')).toHaveClass('column-drop-target')
        expect(column('To Do')).not.toHaveClass('column-drop-target')
        // When the drag leaves Review
        fireEvent.dragLeave(column('Review'), {dataTransfer, relatedTarget: document.body})
        // Then it is no longer highlighted
        expect(column('Review')).not.toHaveClass('column-drop-target')
    });

    it('should not let guests drag tasks', async () => {
        // Given a guest viewing the board
        render(<KanbanBoard boardId={1} canEditTasks={false}/>)
        await screen.findByText('Write tests')
        // Then the cards are not draggable and dropping does nothing
        expect(card('Write tests')).toHaveAttribute('draggable', 'false')
        dragTask('Write tests', 'Review')
        expect(moveTask).not.toHaveBeenCalled()
    });

    it('should confirm a status change made in the task window', async () => {
        // Given a task in To Do
        vi.mocked(updateTask).mockImplementation((_boardId, taskId, request) =>
            Promise.resolve({...testTasks[0], ...request, id: taskId, version: request.version + 1}))
        render(<KanbanBoard boardId={1}/>)
        fireEvent.click(await screen.findByRole('button', {name: 'Write tests'}))
        // When the user changes its status to Review and saves
        fireEvent.change(screen.getByLabelText('Status'), {target: {value: 'review'}})
        fireEvent.click(screen.getByRole('button', {name: 'Save'}))
        // Then the same confirmation shows
        expect(await screen.findByRole('status')).toHaveTextContent('Moved to Review')
    });

    it('should reorder a task by dropping it on another card', async () => {
        // Given a column with two tasks in custom order
        const ordered = [
            {...baseTask, id: 1, title: 'First', position: 0},
            {...baseTask, id: 2, title: 'Second', position: 1},
        ]
        vi.mocked(getTasks).mockResolvedValue(ordered)
        vi.mocked(moveTask).mockResolvedValue([{...ordered[0], position: 1}, {...ordered[1], position: 0}])
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('First')
        // When the user drops Second onto First
        const dataTransfer = new FakeDataTransfer()
        fireEvent.dragStart(card('Second'), {dataTransfer})
        fireEvent.dragOver(card('First'), {dataTransfer})
        fireEvent.drop(card('First'), {dataTransfer})
        // Then Second is saved above First
        expect(moveTask).toHaveBeenCalledWith(1, 2, 'to-do', 1)
        const titles = within(column('To Do')).getAllByRole('heading', {level: 3}).map(heading => heading.textContent)
        expect(titles).toEqual(['Second', 'First'])
        await screen.findByText('Second')
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    });

    it('should sort tasks by due date and remember the choice', async () => {
        // Given tasks with different due dates
        vi.mocked(getTasks).mockResolvedValue([
            {...baseTask, id: 1, title: 'Later', dueDate: '2026-12-30', position: 0},
            {...baseTask, id: 2, title: 'No date', dueDate: null, position: 1},
            {...baseTask, id: 3, title: 'Sooner', dueDate: '2026-12-20', position: 2},
        ])
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('Later')
        // When the user sorts by due date
        fireEvent.change(screen.getByLabelText('Sort by'), {target: {value: 'due-date'}})
        // Then the soonest is first and undated tasks are last
        const titles = within(column('To Do')).getAllByRole('heading', {level: 3}).map(heading => heading.textContent)
        expect(titles).toEqual(['Sooner', 'Later', 'No date'])
        expect(localStorage.getItem('taskSortOrder:anonymous:1')).toBe('due-date')
    });

    it('should not reorder within a column unless using custom order', async () => {
        // Given the board is sorted by date added
        localStorage.setItem('taskSortOrder:anonymous:1', 'date-added')
        vi.mocked(getTasks).mockResolvedValue([
            {...baseTask, id: 1, title: 'First', position: 0},
            {...baseTask, id: 2, title: 'Second', position: 1},
        ])
        render(<KanbanBoard boardId={1}/>)
        await screen.findByText('First')
        // When the user drops one card on another in the same column
        const dataTransfer = new FakeDataTransfer()
        fireEvent.dragStart(card('Second'), {dataTransfer})
        fireEvent.drop(card('First'), {dataTransfer})
        // Then nothing is saved
        expect(moveTask).not.toHaveBeenCalled()
    });
});
