import Column from "./Column.tsx";
import './KanbanBoard.css'

function KanbanBoard() {

    const columnTitles = ['To Do', 'In Progress', 'Review', 'Done']

    return (
        <div className="kanban-board">
            {columnTitles.map(columnTitle => <Column key={columnTitle} title={columnTitle}/>)}
        </div>
    );
}

export default KanbanBoard
