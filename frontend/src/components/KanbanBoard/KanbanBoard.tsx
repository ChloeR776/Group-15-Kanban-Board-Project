import Column from "../Column/Column.tsx";
import './KanbanBoard.css'
import type {Task} from "../../types/task.ts";
import TaskCard from "../TaskCard/TaskCard.tsx";
import {useEffect, useState} from "react";
import TaskModal from "../TaskModal/TaskModal.tsx";
import {STATUS_OPTIONS} from "../../types/taskOptions.ts";
import {getTasks} from "../../api/tasks.ts";

type KanbanBoardProps = {
    boardId: number
}

function KanbanBoard({boardId}: KanbanBoardProps) {

    const [selectedTaskId, setSelectedTaskId] = useState<null | number>(null)
    const [tasks, setTasks] = useState<Task[] | null>(null)
    const [error, setError] = useState<string | null>(null);
    const selectedTask = tasks?.find(task => task.id === selectedTaskId)

    useEffect(() => {
        getTasks(boardId)
            .then(setTasks)
            .catch(() => setError("Couldn't load your tasks. Please try again."));
    }, [boardId])

    function handleSelectedTask(id: number) {
        setSelectedTaskId(id)
    }

    function handleSaveTask(updatedTask: Task) {
        setTasks(prev => prev && prev.map(task => task.id === updatedTask.id ? updatedTask : task))
    }

    if (error) {
        return <p role="alert"> {error}</p>
    }

    if (tasks === null) {
        return <p>Loading tasks...</p>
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
            {selectedTask &&
                <TaskModal task={selectedTask} onSave={handleSaveTask}
                           onClose={() => setSelectedTaskId(null)}/>
            }

        </main>
    );
}

export default KanbanBoard
