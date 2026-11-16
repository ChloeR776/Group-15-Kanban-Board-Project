import type {Task} from "../types/task.ts";
import {useEffect, useRef} from "react";
import './TaskCard.css'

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
        <dialog ref={modalRef} onClose={onClose}>
            <h2> {task.title}</h2>
            <p>{task.status}</p>
            <button type="button" onClick={onClose}>Close</button>
        </dialog>
    );
}

export default TaskModal