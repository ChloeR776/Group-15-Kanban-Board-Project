import './Column.css'
import {type DragEvent, type ReactNode, useState} from "react";
import {TASK_DRAG_TYPE} from "../../helpers/taskDrag.ts";
type ColumnProps = {
    title: string
    children: ReactNode
    taskCount: number
    collapsed?: boolean
    onToggleCollapsed?: () => void
    onDropTask?: (taskId: number, beforeTaskId: number | null) => void
};

function Column({title, children, taskCount, collapsed = false, onToggleCollapsed, onDropTask}: ColumnProps) {
    const [isDropTarget, setIsDropTarget] = useState(false)

    function acceptTaskDrag(event: DragEvent<HTMLElement>) {
        if (!onDropTask || !event.dataTransfer.types.includes(TASK_DRAG_TYPE)) {
            return
        }
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setIsDropTarget(true)
    }

    function handleDragLeave(event: DragEvent<HTMLElement>) {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsDropTarget(false)
        }
    }

    function handleDrop(event: DragEvent<HTMLElement>) {
        setIsDropTarget(false)
        const taskId = Number(event.dataTransfer.getData(TASK_DRAG_TYPE))
        if (!onDropTask || !taskId) {
            return
        }
        event.preventDefault()
        const targetCard = (event.target as Element).closest("[data-task-id]")
        onDropTask(taskId, targetCard ? Number(targetCard.getAttribute("data-task-id")) : null)
    }

    const classNames = ['column']
    if (collapsed) {
        classNames.push('column-collapsed')
    }
    if (isDropTarget) {
        classNames.push('column-drop-target')
    }

    return (
        <section className={classNames.join(' ')} aria-label={title}
                 onDragEnter={acceptTaskDrag} onDragOver={acceptTaskDrag} onDragLeave={handleDragLeave} onDrop={handleDrop}>
            <header className="column-header">
                <h2>{title}</h2>
                <span className="column-task-count">{taskCount}</span>
                {onToggleCollapsed &&
                    <button type="button" className="column-toggle" onClick={onToggleCollapsed}
                            aria-expanded={!collapsed}
                            aria-label={collapsed ? `Expand ${title} column` : `Collapse ${title} column`}>
                        {collapsed ? '»' : '«'}
                    </button>}
            </header>
            {!collapsed && children}
        </section>
    );
}

export default Column
