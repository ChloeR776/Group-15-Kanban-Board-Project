import Column from "../Column/Column.tsx";
import './KanbanBoard.css'
import type {Task, TaskStatus, UpdateTaskRequest} from "../../types/task.ts";
import TaskCard from "../TaskCard/TaskCard.tsx";
import {useEffect, useState} from "react";
import TaskModal from "../TaskModal/TaskModal.tsx";
import {STATUS_OPTIONS} from "../../types/taskOptions.ts";
import {createTask, deleteTask, getTasks, updateTask} from "../../api/tasks.ts";
import {ApiError} from "../../api/boards.ts";

type KanbanBoardProps = { boardId: number }

type ModalState = { mode: 'create', status: TaskStatus } | { mode: 'edit', taskId: number } | null

type ErrorMessage = { title: string, message: string }

function KanbanBoard({boardId}: KanbanBoardProps) {

    const [modal, setModal] = useState<ModalState>(null)
    const [tasks, setTasks] = useState<Task[] | null>(null)
    const [saveError, setSaveError] = useState<ErrorMessage | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const selectedTask = modal?.mode === 'edit' ? tasks?.find(task => task.id === modal.taskId) : undefined;
    const isModalOpen = modal?.mode === 'create' || selectedTask !== undefined

    useEffect(() => {
        getTasks(boardId)
            .then(setTasks)
            .catch(() => setLoadError("Couldn't load your tasks. Please try again."));
    }, [boardId])

    function handleEditTask(id: number) {
        setSaveError(null)
        setModal({mode: 'edit', taskId: id})
    }

    function handleAddTask(status: TaskStatus) {
        setSaveError(null)
        setModal({mode: 'create', status: status})
    }

    function handleSaveTask(taskInput: UpdateTaskRequest) {
        if (modal?.mode === 'edit') {
            updateTask(boardId, modal.taskId, taskInput)
                .then(savedTask => {
                    setTasks(prev => prev && prev.map(task => task.id === savedTask.id ? savedTask : task))
                    setSaveError(null)
                })
                .catch(error => {
                    if (error instanceof ApiError && error.status === 409) {
                        setSaveError({
                            title: "Your changes weren't saved",
                            message: "This task has been updated while you were editing. The board is now showing the latest saved version."
                        })
                        getTasks(boardId).then(setTasks)
                    } else {
                        setSaveError({title: "Couldn't save your task", message: "Please try again."})
                    }
                })
        } else if (modal?.mode === 'create') {
            createTask(boardId, taskInput)
                .then(savedTask => {
                    setTasks(prev => prev && [...prev, savedTask])
                    setSaveError(null)
                })
                .catch(() => setSaveError({title: "Couldn't create your task", message: "Please try again."})
                )
        }

    }

    function handleDeleteTask() {
        if (modal?.mode === 'edit') {
            deleteTask(boardId, modal.taskId)
                .then(() => {
                    setTasks(prev => prev && prev.filter(task => task.id !== modal.taskId))
                    setSaveError(null)
                    setModal(null)
                })
                .catch(() => setSaveError({title: "Couldn't delete this task", message: "Please try again."}))
        }
    }

    if (loadError) {
        return <p role="alert">{loadError}</p>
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
                        {columnTasks.map(task => <TaskCard key={task.id} onSelect={() => handleEditTask(task.id)}
                                                           task={task}/>)
                        }
                    </Column>)
                })}
                {isModalOpen &&
                    <TaskModal task={selectedTask}
                               initialStatus={modal?.mode === 'create' ? modal.status : undefined}
                               onSave={handleSaveTask}
                               onClose={() => setModal(null)}
                               onDelete={handleDeleteTask}
                    />
                }

            </main>
            {saveError &&
                <div role="alert" className="board-error">
                    <div>
                        <strong>{saveError.title}</strong>
                        <p>{saveError.message}</p>
                    </div>
                    <button type="button" onClick={() => setSaveError(null)}>×</button>
                </div>
            }
        </>
    );
}

export default KanbanBoard
