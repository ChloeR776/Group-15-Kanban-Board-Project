import type {Task} from "../../types/task.ts";
import {describe, expect, it, vi} from "vitest";
import {act, fireEvent, render, screen} from "@testing-library/react";
import '@testing-library/jest-dom/vitest'
import TaskModal from "./TaskModal.tsx";
import {CONTEXT_TEMPLATE} from "../../helpers/contextTemplate.ts";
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

    it('should pre-fill the context of a new task with the template headings', () => {
        // Given there is no existing task
        // When the task modal is displayed
        render(<TaskModal onClose={() => {
        }} onSave={() => {
        }}/>)
        // Then the context field shows each template heading
        const context = (screen.getByLabelText('Context') as HTMLTextAreaElement).value
        for (const heading of ['Background:', 'Constraints:', 'Tried so far:', 'Outcome:', 'Pick up:']) {
            expect(context).toContain(heading)
        }
    });

    it('should not pre-fill the context of an existing task', () => {
        // Given an existing task with no context
        // When the task modal is displayed
        render(<TaskModal task={testTask} onClose={() => {
        }} onSave={() => {
        }}/>)
        // Then the context field is empty
        expect(screen.getByLabelText('Context')).toHaveValue('')
    });

    it('should save the template headings when the context is left unchanged', () => {
        // Given a new task with the template untouched
        const onSave = vi.fn()
        render(<TaskModal onClose={() => {
        }} onSave={onSave}/>)
        // When the user gives it a title and clicks Save
        fireEvent.change(screen.getByLabelText(/Title/), {target: {value: 'New task'}})
        fireEvent.click(screen.getByRole('button', {name: 'Save'}))
        // Then the task is saved with the template headings as its context
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({context: CONTEXT_TEMPLATE.trim()}))
    });

    it('should save the context when the template is filled in', () => {
        // Given a new task
        const onSave = vi.fn()
        render(<TaskModal onClose={() => {
        }} onSave={onSave}/>)
        // When the user fills in the background and clicks Save
        fireEvent.change(screen.getByLabelText(/Title/), {target: {value: 'New task'}})
        fireEvent.change(screen.getByLabelText('Context'), {target: {value: 'Background: login is slow\n\nConstraints:'}})
        fireEvent.click(screen.getByRole('button', {name: 'Save'}))
        // Then the filled in context is saved
        expect(onSave).toHaveBeenCalledWith(expect.objectContaining({context: 'Background: login is slow\n\nConstraints:'}))
    });

    it('should copy the context to the clipboard and confirm it', async () => {
        // Given a task with some context
        const writeText = vi.fn().mockResolvedValue(undefined)
        Object.defineProperty(navigator, 'clipboard', {value: {writeText}, configurable: true})
        render(<TaskModal task={{...testTask, context: 'Background: slow login'}} onClose={() => {
        }} onSave={() => {
        }}/>)
        // When the user clicks Copy context
        fireEvent.click(screen.getByRole('button', {name: 'Copy context'}))
        // Then the context is copied and a confirmation shows
        expect(await screen.findByRole('status')).toHaveTextContent('Context copied to clipboard.')
        expect(writeText).toHaveBeenCalledWith('Background: slow login')
    });

    it('should copy context the user has just typed', async () => {
        // Given a task being edited
        const writeText = vi.fn().mockResolvedValue(undefined)
        Object.defineProperty(navigator, 'clipboard', {value: {writeText}, configurable: true})
        render(<TaskModal task={testTask} onClose={() => {
        }} onSave={() => {
        }}/>)
        // When the user types some context and clicks Copy context before saving
        fireEvent.change(screen.getByLabelText('Context'), {target: {value: 'Tried so far: restarting'}})
        fireEvent.click(screen.getByRole('button', {name: 'Copy context'}))
        // Then the typed context is copied
        await screen.findByRole('status')
        expect(writeText).toHaveBeenCalledWith('Tried so far: restarting')
    });

    it('should show an error when copying fails', async () => {
        // Given the browser blocks clipboard access
        const writeText = vi.fn().mockRejectedValue(new Error('Blocked'))
        Object.defineProperty(navigator, 'clipboard', {value: {writeText}, configurable: true})
        render(<TaskModal task={{...testTask, context: 'Background: slow login'}} onClose={() => {
        }} onSave={() => {
        }}/>)
        // When the user clicks Copy context
        fireEvent.click(screen.getByRole('button', {name: 'Copy context'}))
        // Then an error explains it wasn't copied
        expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't copy the context.")
    });

    it('should not copy an empty context', async () => {
        // Given a task with no context
        const writeText = vi.fn().mockResolvedValue(undefined)
        Object.defineProperty(navigator, 'clipboard', {value: {writeText}, configurable: true})
        render(<TaskModal task={testTask} onClose={() => {
        }} onSave={() => {
        }}/>)
        // When the user clicks Copy context
        fireEvent.click(screen.getByRole('button', {name: 'Copy context'}))
        // Then nothing is copied and the user is told why
        expect(await screen.findByRole('alert')).toHaveTextContent("There's no context to copy yet.")
        expect(writeText).not.toHaveBeenCalled()
    });

    it('should hide the confirmation after a few seconds', async () => {
        // Given the context has just been copied
        vi.useFakeTimers()
        Object.defineProperty(navigator, 'clipboard', {value: {writeText: vi.fn().mockResolvedValue(undefined)}, configurable: true})
        render(<TaskModal task={{...testTask, context: 'Background: slow login'}} onClose={() => {
        }} onSave={() => {
        }}/>)
        await act(async () => {
            fireEvent.click(screen.getByRole('button', {name: 'Copy context'}))
        })
        expect(screen.getByRole('status')).toBeInTheDocument()
        // When three seconds pass
        act(() => {
            vi.advanceTimersByTime(3000)
        })
        // Then the confirmation is gone
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
        vi.useRealTimers()
    });
});
