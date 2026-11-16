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
            <header className="task-modal-header">
                <h2> Edit task</h2>
                <button type="button" onClick={onClose}>Close</button>
            </header>
            <h3> {task.title}</h3>
            <p>{task.status}</p>
        </dialog>
    );
}

export default TaskModal