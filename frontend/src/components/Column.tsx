import './Column.css'
import type {ReactNode} from "react";
type ColumnProps = {
    title: string
    children: ReactNode
};

function Column({title, children}: ColumnProps) {
    return (
        <section className="column">
            <header className="column-header">
                <h2>{title}</h2>
                <span className="column-task-count">0</span>
            </header>
            {children}
        </section>
    );
}

export default Column