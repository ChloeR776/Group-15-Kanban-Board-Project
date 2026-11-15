import Column from "./Column.tsx";
import './KanbanBoard.css'

type TaskStatus = 'to-do' | 'in-progress' | 'review' | 'done'

type ColumnSetup = {
    status: TaskStatus;
    title: string
}
const columns: ColumnSetup[] = [
    {status: 'to-do', title: 'To Do'},
    {status: 'in-progress', title: 'In Progress'},
    {status: 'review', title: 'Review'},
    {status: 'done', title: 'Done'}
]

function KanbanBoard() {

    return (
        <main className="kanban-board">
            {columns.map(column => <Column key={column.status} title={column.title}/>)}
        </main>
    );
}

export default KanbanBoard
