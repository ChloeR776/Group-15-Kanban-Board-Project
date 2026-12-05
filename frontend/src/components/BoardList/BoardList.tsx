import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { ApiError, confirmDeleteBoard, createBoard, deleteBoard, getBoards, hasRoleAtLeast, renameBoard, ROLE_LABELS, type BoardSummary } from "../../api/boards.ts";
import "./BoardList.css";

// Keeps the list in the same A to Z order the backend uses
function sortByName(boards: BoardSummary[]): BoardSummary[] {
	return [...boards].sort((first, second) => first.name.localeCompare(second.name, undefined, { sensitivity: "base" }));
}

type BoardListProps = {
	onOpenBoard: (boardId: number, justCreated?: boolean) => void;
};

function BoardList({ onOpenBoard }: BoardListProps) {
	const [boards, setBoards] = useState<BoardSummary[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	// Whether the inline "new board" name box is showing, and what is typed in it
	const [isCreating, setIsCreating] = useState(false);
	const [newBoardName, setNewBoardName] = useState("");
	// Which board is being renamed (if any), and the name typed for it
	const [renamingId, setRenamingId] = useState<number | null>(null);
	const [renameText, setRenameText] = useState("");

	useEffect(() => {
		getBoards()
			.then(setBoards)
			.catch(() => setError("Couldn't load your boards. Please try again."));
	}, []);

	// Hides the name box and clears what was typed
	function closeCreateForm() {
		setIsCreating(false);
		setNewBoardName("");
	}

	// Escape closes the name box
	function handleNameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Escape") {
			closeCreateForm();
		}
	}

	// Creates the board from the typed name, then opens it
	async function handleCreateBoard(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		// Left blank, so do nothing
		if (newBoardName.trim() === "") {
			return;
		}

		try {
			const created = await createBoard(newBoardName);
			setError(null);
			closeCreateForm();
			// Go straight into the new board with settings open so members can be added
			onOpenBoard(created.id, true);
		} catch (creationError) {
			// Show the backend's message (for example "name too long") if there is one
			setError(creationError instanceof ApiError ? creationError.message : "Couldn't create the board. Please try again.");
		}
	}

	// Opens the rename box on a board card, starting with its current name
	function startRename(board: BoardSummary) {
		setRenamingId(board.id);
		setRenameText(board.name);
	}

	// Saves the new name and keeps the list in A to Z order
	async function handleRenameBoard(event: FormEvent<HTMLFormElement>, boardId: number) {
		event.preventDefault();

		try {
			const renamed = await renameBoard(boardId, renameText);
			setError(null);
			setBoards((current) => sortByName((current ?? []).map((item) => (item.id === boardId ? renamed : item))));
			setRenamingId(null);
		} catch (renameError) {
			setError(renameError instanceof ApiError ? renameError.message : "Couldn't rename the board. Please try again.");
		}
	}

	// Owners can delete a board straight from the list after confirming
	async function handleDeleteBoard(board: BoardSummary) {
		const confirmed = await confirmDeleteBoard(board.name);
		if (!confirmed) {
			return;
		}

		try {
			await deleteBoard(board.id, confirmed.code);
			setError(null);
			setBoards((current) => (current ?? []).filter((item) => item.id !== board.id));
		} catch (deletionError) {
			setError(deletionError instanceof ApiError ? deletionError.message : "Couldn't delete the board. Please try again.");
		}
	}

	return (
		<main className="board-list">
			<h1 className="board-list-title">My boards</h1>

			{/* "+ New board" opens an inline name box in the same card */}
			{isCreating ? (
				<form className="board-list-card board-list-new board-list-create" onSubmit={handleCreateBoard}>
					<input
						aria-label="Board name"
						placeholder="Board name"
						autoFocus
						value={newBoardName}
						onChange={(event) => setNewBoardName(event.target.value)}
						onKeyDown={handleNameKeyDown}
					/>
					<button type="submit">Create</button>
					<button type="button" onClick={closeCreateForm}>
						Cancel
					</button>
				</form>
			) : (
				<button type="button" className="board-list-card board-list-new" onClick={() => setIsCreating(true)}>
					<span className="board-list-name">+ New board</span>
				</button>
			)}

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
						<li key={board.id} className="board-list-row">
							{renamingId === board.id ? (
								// Rename box replaces the card while editing
								<form className="board-list-card board-list-create" onSubmit={(event) => handleRenameBoard(event, board.id)}>
									<input
										aria-label={`New name for ${board.name}`}
										autoFocus
										value={renameText}
										onChange={(event) => setRenameText(event.target.value)}
										onKeyDown={(event) => event.key === "Escape" && setRenamingId(null)}
									/>
									<button type="submit">Save</button>
									<button type="button" onClick={() => setRenamingId(null)}>
										Cancel
									</button>
								</form>
							) : (
								<>
									<button
										type="button"
										className={hasRoleAtLeast(board.role, "ADMIN") ? "board-list-card board-list-card-owned" : "board-list-card"}
										onClick={() => onOpenBoard(board.id)}
									>
										<span className="board-list-name">{board.name}</span>
										<span className="role-badge">{ROLE_LABELS[board.role]}</span>
									</button>
									{/* Pencil for Owners and Admins, bin for Owners only */}
									{hasRoleAtLeast(board.role, "ADMIN") && (
										<div className="board-list-actions">
											<button type="button" className="board-list-icon" onClick={() => startRename(board)} aria-label={`Rename ${board.name}`}>
												<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
													<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
												</svg>
											</button>
											{board.role === "OWNER" && (
												<button
													type="button"
													className="board-list-icon board-list-icon-danger"
													onClick={() => handleDeleteBoard(board)}
													aria-label={`Delete ${board.name}`}
												>
													<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
														<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
													</svg>
												</button>
											)}
										</div>
									)}
								</>
							)}
						</li>
					))}
				</ul>
			)}
		</main>
	);
}

export default BoardList;
