import { useEffect, useState } from "react";
import { getBoards, ROLE_LABELS, type BoardSummary } from "../../api/boards.ts";
import "./BoardList.css";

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

	return (
		<main className="board-list">
			<h1 className="board-list-title">My boards</h1>

			{error && (
				<p className="board-list-error" role="alert">
					<span aria-hidden="true">⚠ </span>
					{error}
				</p>
			)}

			{boards === null && !error && <p className="board-list-empty">Loading boards…</p>}

			{boards?.length === 0 && (
				<p className="board-list-empty">You're not on any boards yet. Ask a board admin to add you.</p>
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
