import type {Task} from "../../types/task.ts";
import './TaskCard.css'
import {formatDateShort} from "../../helpers/date.ts";

type TaskCardProps = {
    task: Task
    onSelect: () => void
}

function TaskCard({task, onSelect}: TaskCardProps) {
    return (
        <article className="task-card">
            <h3>
                <button onClick={onSelect} type="button">{task.title}</button>
            </h3>
            {task.dueDate && <time dateTime={task.dueDate}>Due {formatDateShort(task.dueDate)}</time>}
        </article>
    );
}

export default TaskCard