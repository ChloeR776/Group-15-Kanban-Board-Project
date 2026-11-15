import Column from "./Column.tsx";
import './KanbanBoard.css'
import type {Task, TaskStatus} from "../types/task.ts";
import TaskCard from "./TaskCard.tsx";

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

const tasks: Task[] = [
    {id: 1, title: 'Task 1', status: 'to-do'},
    {id: 2, title: 'Task 2', status: 'to-do'}
]

function KanbanBoard() {

    return (
        <main className="kanban-board">
            {columns.map(column => <Column key={column.status} title={column.title}>
                {tasks
                    .filter(task => task.status == column.status)
                    .map(task => <TaskCard key={task.id} task={task}/>)
                }
            </Column>)}
        </main>
    );
}

export default KanbanBoard
