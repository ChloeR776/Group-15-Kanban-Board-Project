import { useCallback, useEffect, useState } from "react";
import { ApiError, getBoard, ROLE_LABELS, type BoardDetails, hasRoleAtLeast } from "../../api/boards.ts";
import DeliverableBanner from "../DeliverableBanner/DeliverableBanner.tsx";
import BoardSettings from "../BoardSettings/BoardSettings.tsx";
import KanbanBoard from "../KanbanBoard/KanbanBoard.tsx";

import "./BoardPage.css";

type BoardPageProps = {
	boardId: number;
	currentUserId: number;
	onBack: () => void;
	// True when the board was just created, so the settings open straight away
	openSettingsOnLoad?: boolean;
};

function BoardPage({ boardId, currentUserId, onBack, openSettingsOnLoad = false }: BoardPageProps) {
	const [board, setBoard] = useState<BoardDetails | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [settingsOpen, setSettingsOpen] = useState(openSettingsOnLoad);

	const loadBoard = useCallback(() => {
		getBoard(boardId)
			.then(setBoard)
			.catch((err) => {
				if (err instanceof ApiError && err.status === 404) {
					setError("This board doesn't exist or you don't have access to it.");
				} else {
					setError("Couldn't load this board. Please try again.");
				}
			});
	}, [boardId]);

	useEffect(() => {
		loadBoard();
	}, [loadBoard]);

	if (error) {
		return (
			<main className="board-page-message">
				<p role="alert">{error}</p>
				<button type="button" className="board-page-button" onClick={onBack}>
					Back to my boards
				</button>
			</main>
		);
	}

	if (!board) {
		return <p className="board-page-message">Loading board…</p>;
	}

	return (
		<>
			<DeliverableBanner
				board={board}
				canEdit={hasRoleAtLeast(board.role, "ADMIN")}
				onSaved={setBoard}
			/>
			<header className="board-page-header">
				<button type="button" className="board-page-button" onClick={onBack}>
					<span aria-hidden="true">← </span>My boards
				</button>
				<h1 className="board-page-title">{board.name}</h1>
				<span className="role-badge">{ROLE_LABELS[board.role]}</span>
				<button type="button" className="board-page-button" onClick={() => setSettingsOpen(true)}>
					Board settings
				</button>
			</header>
			<KanbanBoard boardId={boardId} currentUserId={currentUserId} canEditTasks={hasRoleAtLeast(board.role, "DEVELOPER")}/>

			{settingsOpen && (
				<BoardSettings
					board={board}
					currentUserId={currentUserId}
					onClose={() => setSettingsOpen(false)}
					onBoardChanged={loadBoard}
					onLeftBoard={onBack}
				/>
			)}
		</>
	);
}

export default BoardPage;
