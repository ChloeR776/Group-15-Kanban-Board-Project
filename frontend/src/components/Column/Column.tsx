import './Column.css'
import type {ReactNode} from "react";
type ColumnProps = {
    title: string
    children: ReactNode
    taskCount: number
};

function Column({title, children, taskCount}: ColumnProps) {
    return (
        <section className="column">
            <header className="column-header">
                <h2>{title}</h2>
                <span className="column-task-count">{taskCount}</span>
            </header>
            {children}
        </section>
    );
}

export default Column