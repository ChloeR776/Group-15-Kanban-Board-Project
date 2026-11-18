import Column from "../Column/Column.tsx";
import './KanbanBoard.css'
import type {Task} from "../../types/task.ts";
import TaskCard from "../TaskCard/TaskCard.tsx";
import {useState} from "react";
import TaskModal from "../TaskModal/TaskModal.tsx";
import {STATUS_OPTIONS} from "../../types/taskOptions.ts";

const sampleTasks: Task[] = [
    {
        id: 1,
        title: 'Task 1',
        status: 'to-do',
        creationDate: '2026-11-18T21:15:37+00:00',
        type: "feature",
        description: null,
        dueDate: null,
        context: null,
        aiToolUsed: null,
        assigneeId: null
    },
    {
        id: 2, title: 'Task 2',
        status: 'to-do',
        description: null,
        creationDate: '2026-11-18T21:15:37+00:00',
        dueDate: null,
        context: null,
        aiToolUsed: null,
        type: 'feature',
        assigneeId: null
    }
]

function KanbanBoard() {

    const [selectedTaskId, setSelectedTaskId] = useState<null | number>(null)
    const [tasks, setTasks] = useState(sampleTasks)
    const selectedTask = tasks.find(task => task.id === selectedTaskId)

    function handleSelectedTask(id: number) {
        setSelectedTaskId(id)
    }

    function handleSaveTask(updatedTask: Task) {
        setTasks(prev => prev.map(task => task.id === updatedTask.id ? updatedTask : task))
    }

    return (
        <main className="kanban-board">
            {STATUS_OPTIONS.map(column => {
                const columnTasks = tasks.filter(task => task.status === column.value)
                return (<Column key={column.value} title={column.label}
                                taskCount={columnTasks.length}>
                    {columnTasks.map(task => <TaskCard key={task.id} onSelect={() => handleSelectedTask(task.id)}
                                                       task={task}/>)
                    }
                </Column>)
            })}
            {selectedTask !== undefined ?
                <TaskModal task={selectedTask} onSave={handleSaveTask}
                           onClose={() => setSelectedTaskId(null)}/>
                : null}

        </main>
    );
}

export default KanbanBoard
