import type {AiTool, TaskStatus, TaskType} from "./task.ts";

const TYPE_OPTIONS: { value: TaskType; label: string }[] = [
    {value: 'feature', label: 'Feature'},
    {value: 'bug', label: 'Bug'}
]

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
    {value: 'to-do', label: 'To Do'},
    {value: 'in-progress', label: 'In Progress'},
    {value: 'review', label: 'Review'},
    {value: 'done', label: 'Done'}
]

const AI_TOOL_OPTIONS: { value: AiTool; label: string }[] = [
    {value: 'chatgpt', label: 'ChatGPT'},
    {value: 'claude', label: 'Claude'},
    {value: 'cursor', label: 'Cursor'},
    {value: 'lovable', label: 'Lovable'},
    {value: 'replit', label: 'Replit'},
    {value: 'other', label: 'Other'}
]

export {TYPE_OPTIONS, STATUS_OPTIONS, AI_TOOL_OPTIONS}