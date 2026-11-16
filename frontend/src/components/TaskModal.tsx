import type {Task} from "../types/task.ts";
import {useEffect, useRef} from "react";
import './TaskModal.css'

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
                    <button type="button" onClick={onClose} aria-label="close">x</button>
                </header>

                <div className="task-modal-body">
                    <div className="task-modal-details">
                        <label>
                            Title
                            <input type="text" defaultValue={task.title} required/>
                        </label>

                        <label>
                            Type
                            <select></select>
                        </label>

                        <label>
                            Description
                            <textarea defaultValue={task.description ?? ''}/>
                        </label>

                        <label>
                            Hand off to...
                            <select></select>
                        </label>

                        <div className="task-modal-row">
                            <label>
                                Due date
                                <input type="date"/>
                            </label>

                            <label>
                                Status
                                <select></select>
                            </label>
                        </div>
                    </div>
                    <div className="task-modal-context">
                        <label className="task-modal-context-field">
                            Context
                            <textarea defaultValue={task.context ?? ''}/>
                        </label>
                        <label>
                            AI tool
                            <select></select>
                        </label>
                    </div>
                </div>
                <footer className="task-modal-footer">
                    <button type="button">Delete task</button>
                    <div>
                        <button type="button" onClick={onClose}>Cancel</button>
                        <button type="submit">Save</button>
                    </div>
                </footer>
            </form>
        </dialog>
    );
}

export default TaskModal