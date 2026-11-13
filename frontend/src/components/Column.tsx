import './Column.css'
type ColumnProps = {
    title: string
};

function Column({title}: ColumnProps) {
    return (
        <section className="column">
            <h2>{title}</h2>
        </section>
    );
}

export default Column