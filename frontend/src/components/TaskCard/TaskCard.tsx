import type {Task} from "../../types/task.ts";
import './TaskCard.css'

type TaskCardProps = {
    task: Task
    onSelect: () => void
}

function formatDate(date: string): string {
    const dateToFormat = new Date(date + 'T00:00:00')
    return dateToFormat.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})
}

function TaskCard({task, onSelect}: TaskCardProps) {
    return (
        <article className="task-card">
            <h3>
                <button onClick={onSelect} type="button">{task.title}</button>
            </h3>
            {task.dueDate && <time dateTime={task.dueDate}>Due {formatDate(task.dueDate)}</time>}
        </article>
    );
}

export default TaskCard