import './Column.css'
import type {ReactNode} from "react";
type ColumnProps = {
    title: string
    children: ReactNode
    taskCount: number
    collapsed?: boolean
    onToggleCollapsed?: () => void
};

function Column({title, children, taskCount, collapsed = false, onToggleCollapsed}: ColumnProps) {
    return (
        <section className={collapsed ? 'column column-collapsed' : 'column'} aria-label={title}>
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
