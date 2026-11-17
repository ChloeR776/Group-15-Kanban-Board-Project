import Column from "./Column.tsx";
import './KanbanBoard.css'
import type {Task} from "../types/task.ts";
import TaskCard from "./TaskCard.tsx";
import {useState} from "react";
import TaskModal from "./TaskModal.tsx";
import {STATUS_OPTIONS} from "../types/taskOptions.ts";

const sampleTasks: Task[] = [
    {
        id: 1, title: 'Task 1', status: 'to-do', creationDate: 'Placeholder', type: "feature",
        description: null,
        dueDate: null,
        context: null,
        aiToolUsed: null,
        assigneeId: null
    },
    {
        id: 2, title: 'Task 2', status: 'to-do',
        description: null,
        creationDate: "",
        dueDate: null,
        context: null,
        aiToolUsed: null,
        type: "feature",
        assigneeId: null
    }
]

function KanbanBoard() {

    const [selectedTaskId, setSelectedTaskId] = useState<null | number>(null)
    const [tasks, setTasks] = useState(sampleTasks)
    const selectedTask = tasks.find(task => task.id === selectedTaskId)

    function handleSelectedTask(id: number) {
        setSelectedTaskId(id)
        console.log("Task ID: " + id)
    }

    function handleSaveTask(updatedTask: Task) {
        setTasks(tasks.map(task => task.id === updatedTask.id ? updatedTask : task))
    }

    return (
        <main className="kanban-board">
            {STATUS_OPTIONS.map(column => {
                return (<Column key={column.value} title={column.label}
                                taskCount={tasks.filter(task => task.status === column.value).length}>
                    {tasks
                        .filter(task => task.status === column.value)
                        .map(task => <TaskCard key={task.id} onSelect={() => handleSelectedTask(task.id)} task={task}/>)
                    }
                </Column>)
            })}
            {selectedTask !== undefined ?
                <TaskModal task={selectedTask} onSave={handleSaveTask}
                           onClose={() => setSelectedTaskId(null)}>
                </TaskModal> : null}

        </main>
    );
}

export default KanbanBoard
