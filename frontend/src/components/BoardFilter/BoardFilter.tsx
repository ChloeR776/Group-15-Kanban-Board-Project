import './BoardFilter.css'
import {isFiltering, NO_FILTER, type TaskFilter} from "../../helpers/taskFilter.ts";
import type {BoardMember} from "../../api/boards.ts";
import {TYPE_OPTIONS} from "../../types/taskOptions.ts";

type BoardFilterProps = {
    filter: TaskFilter
    members: BoardMember[]
    onChange: (filter: TaskFilter) => void
}

function BoardFilter({filter, members, onChange}: BoardFilterProps) {
    function changeOwner(value: string) {
        const owner = value === 'all' || value === 'unassigned' ? value : Number(value)
        onChange({...filter, owner})
    }

    return (
        <div className="board-filter">
            <label>
                Owner
                <select value={String(filter.owner)} onChange={event => changeOwner(event.target.value)}>
                    <option value="all">Everyone</option>
                    <option value="unassigned">Unassigned</option>
                    {members.map(member =>
                        <option key={member.userId} value={member.userId}>{member.username}</option>)}
                </select>
            </label>
            <label>
                Type
                <select value={filter.type}
                        onChange={event => onChange({...filter, type: event.target.value as TaskFilter['type']})}>
                    <option value="all">All types</option>
                    {TYPE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
            </label>
            {isFiltering(filter) &&
                <button type="button" className="board-filter-clear" onClick={() => onChange(NO_FILTER)}>
                    Clear filters
                </button>}
        </div>
    );
}

export default BoardFilter
