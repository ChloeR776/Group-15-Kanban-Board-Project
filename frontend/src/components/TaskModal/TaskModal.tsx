import type {AiTool, Task, TaskStatus, TaskType, UpdateTaskRequest} from "../../types/task.ts";
import {useEffect, useRef, type SubmitEvent, useState} from "react";
import './TaskModal.css'
import AiContextTimestamp from "../AiContextTimestamp/AiContextTimestamp.tsx";
import {AI_TOOL_OPTIONS, STATUS_OPTIONS, TYPE_OPTIONS} from "../../types/taskOptions.ts";
import {formatDateLong} from "../../helpers/date.ts";
import {CONTEXT_TEMPLATE, isUnchangedTemplate} from "../../helpers/contextTemplate.ts";
import type {BoardMember} from "../../api/boards.ts";

type TaskModalProps = {
    task?: Task;
    initialStatus?: TaskStatus;
    members?: BoardMember[];
    onClose: () => void;
    onSave: (taskInput: UpdateTaskRequest) => Promise<void>;
    onDelete?: () => void;
    error?: { title: string, message: string } | null;
    onDismissError?: () => void;
}

type CopyNotice = { copied: boolean, message: string }

const COPY_NOTICE_DURATION = 3000

function TaskModal({task, initialStatus, members = [], onClose, onSave, onDelete, error, onDismissError}: TaskModalProps) {
    const modalRef = useRef<HTMLDialogElement>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [versionBeforeChange] = useState(task?.version)
    const contextRef = useRef<HTMLTextAreaElement>(null);
    const [copyNotice, setCopyNotice] = useState<CopyNotice | null>(null);

    useEffect(() => {
        if (!copyNotice) {
            return
        }
        const timer = setTimeout(() => setCopyNotice(null), COPY_NOTICE_DURATION)
        return () => clearTimeout(timer)
    }, [copyNotice])


    useEffect(() => {
        modalRef.current?.showModal();
    }, [])

    async function copyContext() {
        const context = contextRef.current?.value.trim() ?? ''
        if (context === '' || isUnchangedTemplate(context)) {
            setCopyNotice({copied: false, message: "There's no context to copy yet."})
            return
        }
        try {
            await navigator.clipboard.writeText(context)
            setCopyNotice({copied: true, message: 'Context copied to clipboard.'})
        } catch {
            setCopyNotice({copied: false, message: "Couldn't copy the context. Select the text and copy it yourself."})
        }
    }

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)

        function getFormDataText(name: string): string | null {
            return String(formData.get(name)).trim() || null
        }

        function getContextText(): string | null {
            const context = getFormDataText('context')
            return context === null || isUnchangedTemplate(context) ? null : context
        }

        const title = getFormDataText('title')
        if (title === null) {
            return
        }

        const taskInput: UpdateTaskRequest = {
            title: title,
            status: formData.get('status') as TaskStatus,
            type: formData.get('type') as TaskType,
            description: getFormDataText('description'),
            dueDate: getFormDataText('dueDate'),
            context: getContextText(),
            aiToolUsed: formData.get('aiToolUsed') as AiTool || null,
            // An empty value means Unassigned
            assigneeId: formData.get('assigneeId') ? Number(formData.get('assigneeId')) : null,
            version: versionBeforeChange ?? 0,
            aiContextUpdatedAt: getFormDataText('aiContextUpdatedAt')

        }
        setIsSaving(true)
        try {
            await onSave(taskInput)
            onClose()
        } catch {
            // Keep the modal open so that the user can fix the error.
        } finally {
            setIsSaving(false)
        }

    }

    return (
        <dialog ref={modalRef} onClose={onClose} className="task-modal">
            {error && <div role="alert" className="board-error">
                <div>
                    <strong>{error.title}</strong>
                    <p>{error.message}</p>
                </div>
                <button type="button" onClick={onDismissError}>×</button>
            </div>}
            <form onSubmit={handleSubmit}>
                <header className="task-modal-header">
                    <div className="task-modal-title">
                        <h2>{task ? 'Edit task' : 'Add task'}</h2>
                        {task && <span className="task-modal-added"> Added {formatDateLong(task.creationDate)}</span>}
                    </div>
                    <button type="button" onClick={onClose} aria-label="Close">×</button>
                </header>
                <div className="task-modal-body">
                    <div className="task-modal-details">
                        <label>
                            <span>Title<span className="task-modal-hint"> (required) </span></span>
                            <input type="text" name="title" defaultValue={task?.title} required/>
                        </label>

                        <label>
                            Type
                            <select defaultValue={task?.type} name="type">
                                {TYPE_OPTIONS.map(option => <option key={option.value}
                                                                    value={option.value}>{option.label}</option>)}
                            </select>
                        </label>

                        <label>
                            Description
                            <textarea defaultValue={task?.description ?? ''} name="description"/>
                        </label>

                        <label className="task-modal-divider">
                            Hand off to...
                            <select name="assigneeId" defaultValue={task?.assigneeId ?? ''}>
                                <option value="">Unassigned</option>
                                {members.map(member =>
                                    <option key={member.userId} value={member.userId}>{member.username}</option>)}
                            </select>
                        </label>

                        <div className="task-modal-row">
                            <label>
                                Due date
                                <input type="date" name="dueDate" defaultValue={task?.dueDate?.slice(0, 10) ?? ''}/>
                            </label>

                            <label>
                                Status
                                <select defaultValue={task?.status ?? initialStatus} name="status">
                                    {STATUS_OPTIONS.map(option => <option key={option.value}
                                                                          value={option.value}>{option.label}</option>)}
                                </select>
                            </label>
                        </div>
                    </div>
                    <div className="task-modal-context">
                        <label className="task-modal-context-field">
                            Context
                            <textarea defaultValue={task ? task.context ?? '' : CONTEXT_TEMPLATE} name="context" ref={contextRef}/>
                        </label>
                        <button type="button" className="task-modal-copy" onClick={copyContext}>Copy context</button>
                        {copyNotice &&
                            <p role={copyNotice.copied ? 'status' : 'alert'}
                               className={copyNotice.copied ? 'copy-notice' : 'copy-notice copy-notice-failed'}>
                                {copyNotice.message}
                            </p>}
                        <label>

                            <span> AI tool<span className="task-modal-hint"> (optional)</span></span>
                            <select defaultValue={task?.aiToolUsed ?? ''} name="aiToolUsed">
                                <option value="">None</option>
                                {AI_TOOL_OPTIONS.map(option =>
                                    <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                        </label>
                        <AiContextTimestamp updatedAt={task?.aiContextUpdatedAt ?? ''} />
                    </div>
                </div>
                <footer className="task-modal-footer">
                    {task && onDelete &&
                        <button type="button" className="task-modal-delete" onClick={onDelete}>Delete task</button>}
                    <div className="task-modal-actions">
                        <button type="button" onClick={onClose}>Cancel</button>
                        <button type="submit" className="task-modal-save" disabled={isSaving}>Save</button>
                    </div>
                </footer>
            </form>
        </dialog>
    );
}

export default TaskModal
