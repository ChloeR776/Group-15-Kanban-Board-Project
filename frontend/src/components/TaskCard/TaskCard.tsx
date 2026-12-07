import type {Task} from "../../types/task.ts";
import type {BoardMember} from "../../api/boards.ts";
import TypeBadge from "../TypeBadge/TypeBadge.tsx";
import './TaskCard.css'
import {formatDateShort} from "../../helpers/date.ts";


type TaskCardProps = {
    task: Task
    assignee?: BoardMember
    onSelect: () => void
}

// Makes up to two initials from a name, for example "jane.smith@uni.ac.uk" gives "JS"
export function getInitials(name: string): string {
    const parts = name.split("@")[0].split(/[\s._-]+/).filter(part => part !== "")
    return parts.slice(0, 2).map(part => part[0].toUpperCase()).join("")
}

function TaskCard({task, assignee, onSelect}: TaskCardProps) {
    return (
        <article className="task-card">
            <h3>
                <button onClick={onSelect} type="button">{task.title}</button>
                <TypeBadge type={task.type} />
            </h3>
            {task.dueDate && <time dateTime={task.dueDate}>Due {formatDateShort(task.dueDate)}</time>}
            {assignee ? (
                <p className="task-card-assignee">
                    <span className="task-card-avatar" aria-hidden="true">{getInitials(assignee.username)}</span>
                    {assignee.username}
                </p>
            ) : (
                <p className="task-card-assignee task-card-unassigned">Unassigned</p>
            )}
        </article>
    );
}

export default TaskCard