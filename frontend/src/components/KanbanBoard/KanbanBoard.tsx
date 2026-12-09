import Column from "../Column/Column.tsx";
import './KanbanBoard.css'
import type {Task, TaskStatus, UpdateTaskRequest} from "../../types/task.ts";
import TaskCard from "../TaskCard/TaskCard.tsx";
import {useEffect, useState} from "react";
import TaskModal from "../TaskModal/TaskModal.tsx";
import {STATUS_OPTIONS} from "../../types/taskOptions.ts";
import {createTask, deleteTask, getTasks, moveTask, updateTask} from "../../api/tasks.ts";
import {ApiError, getMembers, type BoardMember} from "../../api/boards.ts";
import BoardFilter from "../BoardFilter/BoardFilter.tsx";
import {matchesFilter, NO_FILTER, type TaskFilter} from "../../helpers/taskFilter.ts";
import {applyMove, isSamePlace, SORT_OPTIONS, sortTasks, type TaskSort} from "../../helpers/taskSort.ts";

type KanbanBoardProps = { boardId: number, currentUserId?: number, canEditTasks?: boolean }

type ModalState = { mode: 'create', status: TaskStatus } | { mode: 'edit', taskId: number } | null

type ErrorMessage = { title: string, message: string }

const MOVE_NOTICE_DURATION = 3000

function preferenceKey(name: string, userId: number | undefined, boardId: number): string {
    return `${name}:${userId ?? 'anonymous'}:${boardId}`
}

function savedSort(key: string): TaskSort {
    const saved = localStorage.getItem(key)
    return SORT_OPTIONS.some(option => option.value === saved) ? saved as TaskSort : 'custom'
}

function statusLabel(status: TaskStatus): string {
    return STATUS_OPTIONS.find(option => option.value === status)?.label ?? status
}

function KanbanBoard({boardId, currentUserId, canEditTasks = true}: KanbanBoardProps) {
    const doneCollapsedKey = preferenceKey('doneColumnCollapsed', currentUserId, boardId)
    const sortKey = preferenceKey('taskSortOrder', currentUserId, boardId)

    const [modal, setModal] = useState<ModalState>(null)
    const [tasks, setTasks] = useState<Task[] | null>(null)
    const [saveError, setSaveError] = useState<ErrorMessage | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [members, setMembers] = useState<BoardMember[]>([])
    const [doneCollapsed, setDoneCollapsed] = useState(() => localStorage.getItem(doneCollapsedKey) === 'true')
    const [filter, setFilter] = useState<TaskFilter>(NO_FILTER)
    const [moveNotice, setMoveNotice] = useState<string | null>(null)
    const [sort, setSort] = useState<TaskSort>(() => savedSort(sortKey))
    const selectedTask = modal?.mode === 'edit' ? tasks?.find(task => task.id === modal.taskId) : undefined;
    const isModalOpen = modal?.mode === 'create' || selectedTask !== undefined

    useEffect(() => {
        getTasks(boardId)
            .then(setTasks)
            .catch(() => setLoadError("Couldn't load your tasks. Please try again."));
        // Members fill the hand off dropdown. If this fails the board still works, just with no one to pick
        getMembers(boardId)
            .then(setMembers)
            .catch(() => setMembers([]));
    }, [boardId])

    useEffect(() => {
        const taskChanges = new EventSource(`/api/boards/${boardId}/tasks/changes`)
        taskChanges.onmessage = () => getTasks(boardId).then(setTasks)
        return () => taskChanges.close()

    }, [boardId]);

    useEffect(() => {
        if (!moveNotice) {
            return
        }
        const timer = setTimeout(() => setMoveNotice(null), MOVE_NOTICE_DURATION)
        return () => clearTimeout(timer)
    }, [moveNotice])

    function handleMoveTask(taskId: number, status: TaskStatus, droppedOnTaskId: number | null) {
        if (!tasks) {
            return
        }
        const movedTask = tasks.find(task => task.id === taskId)
        const beforeTaskId = sort === 'custom' ? droppedOnTaskId : null
        if (!movedTask || (sort !== 'custom' && movedTask.status === status) || isSamePlace(tasks, taskId, status, beforeTaskId)) {
            return
        }
        const tasksBeforeMove = tasks
        setSaveError(null)
        setTasks(applyMove(tasks, taskId, status, beforeTaskId))
        moveTask(boardId, taskId, status, beforeTaskId)
            .then(savedTasks => {
                setTasks(savedTasks)
                if (movedTask.status !== status) {
                    setMoveNotice(`Moved to ${statusLabel(status)}`)
                }
            })
            .catch(() => {
                setTasks(tasksBeforeMove)
                setMoveNotice(null)
                setSaveError({title: "The task wasn't moved", message: "It's back where it was. Please try again."})
            })
    }

    function changeSort(newSort: TaskSort) {
        localStorage.setItem(sortKey, newSort)
        setSort(newSort)
    }

    function toggleDoneCollapsed() {
        const collapsed = !doneCollapsed
        localStorage.setItem(doneCollapsedKey, String(collapsed))
        setDoneCollapsed(collapsed)
    }

    function handleEditTask(id: number) {
        setSaveError(null)
        setModal({mode: 'edit', taskId: id})
    }

    function handleCloseModal() {
        setModal(null)
        setSaveError(null)
    }

    function handleAddTask(status: TaskStatus) {
        setSaveError(null)
        setModal({mode: 'create', status: status})
    }

    function handleSaveTask(taskInput: UpdateTaskRequest): Promise<void> {
        if (modal?.mode === 'edit') {
            const statusBefore = selectedTask?.status
            return updateTask(boardId, modal.taskId, taskInput)
                .then(savedTask => {
                    setTasks(prev => prev && prev.map(task => task.id === savedTask.id ? savedTask : task))
                    if (savedTask.status !== statusBefore) {
                        setMoveNotice(`Moved to ${statusLabel(savedTask.status)}`)
                    }
                    setSaveError(null)
                })
                .catch(error => {
                    if (error instanceof ApiError && error.status === 409) {
                        setSaveError({
                            title: "Your changes weren't saved",
                            message: "This task has been updated while you were editing. The board is now showing the latest saved version."
                        })
                        getTasks(boardId).then(setTasks)
                        setModal(null)
                    } else {
                        setSaveError({title: "Couldn't save your task", message: getErrorMessage(error)})
                    }
                    throw error
                })
        } else if (modal?.mode === 'create') {
            return createTask(boardId, taskInput)
                .then(savedTask => {
                    setTasks(prev => prev && [...prev, savedTask])
                    setSaveError(null)
                })
                .catch(error => {
                    setSaveError({title: "Couldn't create your task", message: getErrorMessage(error)})
                    throw error
                })
        }
        return Promise.resolve()

    }

    function handleDeleteTask() {
        if (modal?.mode === 'edit') {
            deleteTask(boardId, modal.taskId)
                .then(() => {
                    setTasks(prev => prev && prev.filter(task => task.id !== modal.taskId))
                    handleCloseModal()
                })
                .catch(() => setSaveError({title: "Couldn't delete this task", message: "Please try again."}))
        }
    }

    function getErrorMessage(error: unknown): string {
        return error instanceof ApiError && error.status === 400 ? error.message : "Please try again."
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
                <BoardFilter filter={filter} members={members} onChange={setFilter}/>
                <label className="board-sort">
                    Sort by
                    <select value={sort} onChange={event => changeSort(event.target.value as TaskSort)}>
                        {SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                </label>
                <button type="button" className="new-task-button" onClick={() => handleAddTask('to-do')}>+ New task
                </button>
            </div>
            <main className="kanban-board">
                {STATUS_OPTIONS.map(column => {
                    const columnTasks = sortTasks(tasks.filter(task => task.status === column.value && matchesFilter(task, filter)), sort)
                    const isDone = column.value === 'done'
                    return (<Column key={column.value} title={column.label}
                                    taskCount={columnTasks.length}
                                    collapsed={isDone && doneCollapsed}
                                    onToggleCollapsed={isDone ? toggleDoneCollapsed : undefined}
                                    onDropTask={canEditTasks ? (taskId, beforeTaskId) => handleMoveTask(taskId, column.value, beforeTaskId) : undefined}>
                        {columnTasks.map(task => <TaskCard key={task.id} onSelect={() => handleEditTask(task.id)}
                                                           task={task}
                                                           draggable={canEditTasks}
                                                           assignee={members.find(member => member.userId === task.assigneeId)}/>)
                        }
                    </Column>)
                })}
                {isModalOpen &&
                    <TaskModal task={selectedTask}
                               members={members}
                               initialStatus={modal?.mode === 'create' ? modal.status : undefined}
                               onSave={handleSaveTask}
                               onClose={handleCloseModal}
                               onDelete={handleDeleteTask}
                               error={saveError}
                               onDismissError={() => setSaveError(null)}
                    />
                }

            </main>
            {moveNotice && !isModalOpen &&
                <p role="status" className="board-notice">{moveNotice}</p>
            }
            {saveError && !isModalOpen &&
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
