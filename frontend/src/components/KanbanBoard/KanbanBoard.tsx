import Column from "../Column/Column.tsx";
import './KanbanBoard.css'
import type {Task, TaskStatus, UpdateTaskRequest} from "../../types/task.ts";
import TaskCard from "../TaskCard/TaskCard.tsx";
import {useEffect, useState} from "react";
import TaskModal from "../TaskModal/TaskModal.tsx";
import {STATUS_OPTIONS} from "../../types/taskOptions.ts";
import {createTask, getTasks, updateTask} from "../../api/tasks.ts";

type KanbanBoardProps = {
    boardId: number
}

type ModalState = { mode: 'create', status: TaskStatus } | { mode: 'edit', taskId: number } | null

function KanbanBoard({boardId}: KanbanBoardProps) {

    const [modal, setModal] = useState<ModalState>(null)
    const [tasks, setTasks] = useState<Task[] | null>(null)
    const [error, setError] = useState<string | null>(null);
    const selectedTask = modal?.mode === 'edit' ? tasks?.find(task => task.id === modal.taskId) : undefined;

    useEffect(() => {
        getTasks(boardId)
            .then(setTasks)
            .catch(() => setError("Couldn't load your tasks. Please try again."));
    }, [boardId])

    function handleSelectedTask(id: number) {
        setModal({mode: 'edit', taskId: id})
    }

    function handleAddTask(status: TaskStatus) {
        setModal({mode: 'create', status: status})
    }

    function handleSaveTask(taskInput: UpdateTaskRequest) {
        if (modal?.mode === 'edit') {
            updateTask(boardId, modal.taskId, taskInput)
                .then(savedTask => setTasks(prev => prev && prev.map(task => task.id === savedTask.id ? savedTask : task)))
                .catch(() => setError("Couldn't save your task. Please try again."))
        } else if (modal?.mode === 'create') {
            createTask(boardId, taskInput)
                .then(savedTask => setTasks(prev => prev && [...prev, savedTask]))
                .catch(() => setError("Couldn't save your task. Please try again."))
        }

    }

    if (error) {
        return <p role="alert">{error}</p>
    }

    if (tasks === null) {
        return <p>Loading tasks...</p>
    }

    return (
        <>
            <div className="board-toolbar">
                <button type="button" className="new-task-button" onClick={() => handleAddTask('to-do')}>+ New task
                </button>
            </div>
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
                {modal &&
                    <TaskModal task={selectedTask} initialStatus={modal?.mode === 'create' ? modal.status : undefined}
                               onSave={handleSaveTask}
                               onClose={() => setModal(null)}/>
                }

            </main>
        </>
    );
}

export default KanbanBoard
