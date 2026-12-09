import type {Task} from "../../types/task.ts";
import type {BoardMember} from "../../api/boards.ts";
import TypeBadge from "../TypeBadge/TypeBadge.tsx";
import './TaskCard.css'
import {formatDateShort} from "../../helpers/date.ts";
import {getDueLabel, getDueState} from "../../helpers/dueState.ts";
import {TASK_DRAG_TYPE} from "../../helpers/taskDrag.ts";
import {type DragEvent, useState} from "react";


type TaskCardProps = {
    task: Task
    assignee?: BoardMember
    onSelect: () => void
    draggable?: boolean
}

// Makes up to two initials from a name, for example "jane.smith@uni.ac.uk" gives "JS"
export function getInitials(name: string): string {
    const parts = name.split("@")[0].split(/[\s._-]+/).filter(part => part !== "")
    return parts.slice(0, 2).map(part => part[0].toUpperCase()).join("")
}

function TaskCard({task, assignee, onSelect, draggable = false}: TaskCardProps) {
    const [isDragging, setIsDragging] = useState(false)
    const dueState = getDueState(task)
    const dueLabel = getDueLabel(task)

    function handleDragStart(event: DragEvent<HTMLElement>) {
        event.dataTransfer.setData(TASK_DRAG_TYPE, String(task.id))
        event.dataTransfer.effectAllowed = 'move'
        setIsDragging(true)
    }

    const classNames = ['task-card']
    if (dueState) {
        classNames.push(`task-card-${dueState}`)
    }
    if (draggable) {
        classNames.push('task-card-draggable')
    }
    if (isDragging) {
        classNames.push('task-card-dragging')
    }
    return (
        <article className={classNames.join(' ')} draggable={draggable} data-task-id={task.id}
                 onDragStart={draggable ? handleDragStart : undefined}
                 onDragEnd={() => setIsDragging(false)}>
            {draggable && <span className="task-card-handle" aria-hidden="true" title="Drag to move">⠿</span>}
            <h3>
                <button onClick={onSelect} type="button">{task.title}</button>
                <TypeBadge type={task.type} />
            </h3>
            {task.dueDate && (
                <p className="task-card-due">
                    <time dateTime={task.dueDate}>Due {formatDateShort(task.dueDate)}</time>
                    {dueLabel && <span className="task-card-due-label">{dueLabel}</span>}
                </p>
            )}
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
