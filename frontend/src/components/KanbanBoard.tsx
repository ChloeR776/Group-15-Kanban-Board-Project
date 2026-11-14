import Column from "./Column.tsx";
import './KanbanBoard.css'

const columns = [
    {status: 'to-do', title: 'To Do'},
    {status: 'in-progress', title: 'In Progress'},
    {status: 'review', title: 'Review'},
    {status: 'done', title: 'Done'}
]

function KanbanBoard() {

    return (
        <div className="kanban-board">
            {columns.map(column => <Column key={column.status} title={column.title}/>)}
        </div>
    );
}

export default KanbanBoard
