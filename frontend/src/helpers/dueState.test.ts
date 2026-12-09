import {describe, expect, it} from "vitest";
import {getDueLabel, getDueState} from "./dueState.ts";

const today = new Date(2026, 11, 9, 15, 30)

describe('getDueState', () => {
    it('should be overdue when the due date has passed', () => {
        expect(getDueState({status: 'to-do', dueDate: '2026-12-08'}, today)).toBe('overdue')
    });

    it('should be due soon when due today or tomorrow', () => {
        expect(getDueState({status: 'to-do', dueDate: '2026-12-09'}, today)).toBe('due-soon')
        expect(getDueState({status: 'review', dueDate: '2026-12-10'}, today)).toBe('due-soon')
    });

    it('should be upcoming when due after tomorrow', () => {
        expect(getDueState({status: 'in-progress', dueDate: '2026-12-11'}, today)).toBe('upcoming')
    });

    it('should be done for a finished task even if it is past its due date', () => {
        expect(getDueState({status: 'done', dueDate: '2026-12-01'}, today)).toBe('done')
    });

    it('should have no state when there is no due date', () => {
        expect(getDueState({status: 'to-do', dueDate: null}, today)).toBeNull()
    });

    it('should handle the end of a month', () => {
        const lastDayOfMonth = new Date(2026, 10, 30)
        expect(getDueState({status: 'to-do', dueDate: '2026-12-01'}, lastDayOfMonth)).toBe('due-soon')
    });
});

describe('getDueLabel', () => {
    it('should name the due state for overdue and soon tasks only', () => {
        expect(getDueLabel({status: 'to-do', dueDate: '2026-12-08'}, today)).toBe('Overdue')
        expect(getDueLabel({status: 'to-do', dueDate: '2026-12-09'}, today)).toBe('Due today')
        expect(getDueLabel({status: 'to-do', dueDate: '2026-12-10'}, today)).toBe('Due tomorrow')
        expect(getDueLabel({status: 'to-do', dueDate: '2026-12-20'}, today)).toBeNull()
        expect(getDueLabel({status: 'done', dueDate: '2026-12-08'}, today)).toBeNull()
    });
});
