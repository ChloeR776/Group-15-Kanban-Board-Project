import './Column.css'
type ColumnProps = {
    title: string
};

function Column({title}: ColumnProps) {
    return (
        <section className="column">
            <header className="column-header">
                <h2>{title}</h2>
                <span className="column-task-count">0</span>
            </header>
        </section>
    );
}

export default Column