import Column from "./Column.tsx";
import './KanbanBoard.css'
import type {Task, TaskStatus} from "../types/task.ts";
import TaskCard from "./TaskCard.tsx";
import {useState} from "react";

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

    const [selectedTaskId, setSelectedTaskId] = useState<null | number>(null)

    function handleSelectedTask(id: number) {
        setSelectedTaskId(id)
        console.log("Task ID: " + id)
    }

    return (
        <main className="kanban-board">
            {columns.map(column => {
                return (<Column key={column.status} title={column.title} taskCount={
                    tasks.filter(task => task.status === column.status)
                        .length
                }>
                    {tasks
                        .filter(task => task.status === column.status)
                        .map(task => <TaskCard key={task.id} onSelect={() => handleSelectedTask(task.id)} task={task}/>)
                    }
                </Column>)
            })}
        </main>
    );
}

export default KanbanBoard
