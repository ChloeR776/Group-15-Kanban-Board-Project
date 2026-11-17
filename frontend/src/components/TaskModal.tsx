import type {Task} from "../types/task.ts";
import {useEffect, useRef} from "react";
import './TaskModal.css'
import {AI_TOOL_OPTIONS, STATUS_OPTIONS, TYPE_OPTIONS} from "../types/taskOptions.ts";

type TaskModalProps = {
    task: Task;
    onClose: () => void;
}

function TaskModal({task, onClose}: TaskModalProps) {
    const modalRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        modalRef.current?.showModal();
    }, [])

    return (
        <dialog ref={modalRef} onClose={onClose} className="task-modal">
            <form>
                <header className="task-modal-header">
                    <h2>Edit task</h2>
                    <button type="button" onClick={onClose} aria-label="Close">×</button>
                </header>

                <div className="task-modal-body">
                    <div className="task-modal-details">
                        <label>
                            <span>Title<span className="task-modal-hint"> (required) </span></span>
                            <input type="text" defaultValue={task.title} required/>
                        </label>

                        <label>
                            Type
                            <select defaultValue={task.type}>
                                {TYPE_OPTIONS.map(option => <option key={option.value}
                                                                    value={option.value}>{option.label}</option>)}
                            </select>
                        </label>

                        <label>
                            Description
                            <textarea defaultValue={task.description ?? ''}/>
                        </label>

                        <label className="task-modal-divider">
                            Hand off to...
                            <select></select>
                        </label>

                        <div className="task-modal-row">
                            <label>
                                Due date
                                <input type="date" defaultValue={task.dueDate?.slice(0, 10) ?? ''}/>
                            </label>

                            <label>
                                Status
                                <select defaultValue={task.status}>
                                    {STATUS_OPTIONS.map(option => <option key={option.value}
                                                                          value={option.value}>{option.label}</option>)}
                                </select>
                            </label>
                        </div>
                    </div>
                    <div className="task-modal-context">
                        <label className="task-modal-context-field">
                            Context
                            <textarea defaultValue={task.context ?? ''}/>
                        </label>
                        <label>

                            <span> AI tool<span className="task-modal-hint">(optional)</span></span>
                            <select defaultValue={task.aiToolUsed ?? ''}>
                                <option value="">None</option>
                                {AI_TOOL_OPTIONS.map(option =>
                                    <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                        </label>
                    </div>
                </div>
                <footer className="task-modal-footer">
                    <button type="button" className="task-modal-delete">Delete task</button>
                    <div>
                        <button type="button" onClick={onClose}>Cancel</button>
                        <button type="submit" className="task-modal-save">Save</button>
                    </div>
                </footer>
            </form>
        </dialog>
    );
}

export default TaskModal