import type {Task} from "../types/task.ts";

type TaskCardProps = {
    task: Task
}

function TaskCard({task}: TaskCardProps) {
    return (
        <article>
            {task.title}
        </article>
    );
}

export default TaskCard