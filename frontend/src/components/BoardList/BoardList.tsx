import { useEffect, useState } from "react";
import { ApiError, createBoard, getBoards, ROLE_LABELS, type BoardSummary } from "../../api/boards.ts";
import "./BoardList.css";

// Keeps the list in the same A to Z order the backend uses
function sortByName(boards: BoardSummary[]): BoardSummary[] {
	return [...boards].sort((first, second) => first.name.localeCompare(second.name, undefined, { sensitivity: "base" }));
}

type BoardListProps = {
	onOpenBoard: (boardId: number) => void;
};

function BoardList({ onOpenBoard }: BoardListProps) {
	const [boards, setBoards] = useState<BoardSummary[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		getBoards()
			.then(setBoards)
			.catch(() => setError("Couldn't load your boards. Please try again."));
	}, []);

	// Asks for a board name, creates the board and adds it to the list
	async function handleCreateBoard() {
		const name = window.prompt("Name your new board");
		// Cancelled or left blank, so do nothing
		if (name === null || name.trim() === "") {
			return;
		}

		try {
			const created = await createBoard(name);
			setError(null);
			setBoards((current) => sortByName([...(current ?? []), created]));
		} catch (creationError) {
			// Show the backend's message (for example "name too long") if there is one
			setError(creationError instanceof ApiError ? creationError.message : "Couldn't create the board. Please try again.");
		}
	}

	return (
		<main className="board-list">
			<h1 className="board-list-title">My boards</h1>

			{/* New board button, reuses the board card style */}
			<button type="button" className="board-list-card" onClick={handleCreateBoard}>
				<span className="board-list-name">+ New board</span>
			</button>

			{error && (
				<p className="board-list-error" role="alert">
					<span aria-hidden="true">⚠ </span>
					{error}
				</p>
			)}

			{boards === null && !error && <p className="board-list-empty">Loading boards…</p>}

			{boards?.length === 0 && (
				<p className="board-list-empty">You're not on any boards yet. Create one, or ask a board admin to add you.</p>
			)}

			{boards && boards.length > 0 && (
				<ul className="board-list-items">
					{boards.map((board) => (
						<li key={board.id}>
							<button type="button" className="board-list-card" onClick={() => onOpenBoard(board.id)}>
								<span className="board-list-name">{board.name}</span>
								<span className="role-badge">{ROLE_LABELS[board.role]}</span>
							</button>
						</li>
					))}
				</ul>
			)}
		</main>
	);
}

export default BoardList;
