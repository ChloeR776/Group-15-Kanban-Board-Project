import type {Task} from "../types/task.ts";
import './TaskCard.css'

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
        </article>
    );
}

export default TaskCard