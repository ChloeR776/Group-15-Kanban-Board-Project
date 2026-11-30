import {useCallback, useEffect, useRef, useState, type FormEvent, type SyntheticEvent} from "react";
import {
	addMember,
	ApiError,
	assignableRoles,
	canRemoveMember,
	changeMemberRole,
	confirmDeleteBoard,
	deleteBoard,
	getMembers,
	hasRoleAtLeast,
	removeMember,
	renameBoard,
	ROLE_LABELS,
	transferOwnership,
	type BoardDetails,
	type BoardMember,
	type BoardRole, inviteMember,
} from "../../api/boards.ts";
import "./BoardSettings.css";

type BoardSettingsProps = {
	board: BoardDetails;
	currentUserId: number;
	onClose: () => void;
	onBoardChanged: () => void;
	onLeftBoard: () => void;
};

function BoardSettings({ board, currentUserId, onClose, onBoardChanged, onLeftBoard }: BoardSettingsProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const [members, setMembers] = useState<BoardMember[]>([]);
	const [inviteEmail, setInviteEmail] = useState("");
	const [newMemberEmail, setNewMemberEmail] = useState("");
	// The name typed into the rename box, starting as the current name
	const [boardName, setBoardName] = useState(board.name);
	const [transferTargetId, setTransferTargetId] = useState("");
	const [statusMessage, setStatusMessage] = useState<string | null>(null);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const myRole = board.role;
	const canManageMembers = hasRoleAtLeast(myRole, "ADMIN");
	const isOwner = myRole === "OWNER";
	const otherMembers = members.filter((member) => member.userId !== currentUserId);

	const loadMembers = useCallback(() => {
		return getMembers(board.id).then(setMembers);
	}, [board.id]);

	useEffect(() => {
		dialogRef.current?.showModal();
	}, []);

	useEffect(() => {
		loadMembers().catch(() => setErrorMessage("Couldn't load the member list."));
	}, [loadMembers]);

	async function runAction(action: () => Promise<string>) {
		setBusy(true);
		setErrorMessage(null);
		setStatusMessage(null);

		try {
			setStatusMessage(await action());
		} catch (err) {
			if (err instanceof ApiError) {
				setErrorMessage(err.message);
			} else {
				setErrorMessage("Something went wrong. Please try again.");
			}
		} finally {
			setBusy(false);
		}
	}

	// Saves the new board name, then reloads the board so the header updates
	function handleRename(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();

		runAction(async () => {
			const renamed = await renameBoard(board.id, boardName);
			setBoardName(renamed.name);
			onBoardChanged();
			return `The board is now called ${renamed.name}.`;
		});
	}

	function handleAddMember(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const email = newMemberEmail.trim();
		if (!email) {
			return;
		}

		runAction(async () => {
			const member = await addMember(board.id, email);
			setNewMemberEmail("");
			await loadMembers();
			return `${member.username} was added as a Guest.`;
		});
	}

	function handleInvite(event: SyntheticEvent<HTMLFormElement>) {   // new
		event.preventDefault();
		const email = inviteEmail.trim();
		if (!email) {
			return;
		}

		runAction(async () => {
			await inviteMember(board.id, email);
			setInviteEmail("");
			return `Invitation sent to ${email}.`;
		});
	}

	function handleRoleChange(member: BoardMember, role: BoardRole) {
		runAction(async () => {
			await changeMemberRole(board.id, member.userId, role);
			await loadMembers();
			return `${member.username} is now ${articleFor(role)} ${ROLE_LABELS[role]}.`;
		});
	}

	function handleRemove(member: BoardMember) {
		if (!window.confirm(`Remove ${member.username} from ${board.name}?`)) {
			return;
		}

		runAction(async () => {
			await removeMember(board.id, member.userId);
			await loadMembers();
			return `${member.username} was removed from the board.`;
		});
	}

	function handleLeave() {
		if (!window.confirm(`Leave ${board.name}? You'll need an admin to add you back.`)) {
			return;
		}

		runAction(async () => {
			await removeMember(board.id, currentUserId);
			onLeftBoard();
			return "You left the board.";
		});
	}

	// Confirms, deletes the board, then sends the Owner back to their board list
	function handleDeleteBoard() {
		if (!confirmDeleteBoard(board.name)) {
			return;
		}

		runAction(async () => {
			await deleteBoard(board.id);
			onLeftBoard();
			return "The board was deleted.";
		});
	}

	function handleTransferOwnership(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const newOwner = members.find((member) => member.userId === Number(transferTargetId));
		if (!newOwner) {
			return;
		}
		if (!window.confirm(`Make ${newOwner.username} the owner of ${board.name}? You'll become an Admin.`)) {
			return;
		}

		runAction(async () => {
			setMembers(await transferOwnership(board.id, newOwner.userId));
			setTransferTargetId("");
			onBoardChanged();
			return `${newOwner.username} is now the owner.`;
		});
	}

	return (
		<dialog ref={dialogRef} onClose={onClose} className="board-settings" aria-labelledby="board-settings-title">
			<header className="board-settings-header">
				<h2 id="board-settings-title">Board settings</h2>
				<button type="button" onClick={onClose} aria-label="Close">
					×
				</button>
			</header>

			<div className="board-settings-body">
				<p className="board-settings-message" role="status">
					{statusMessage}
				</p>
				<p className="board-settings-error" role="alert">
					{errorMessage && (
						<>
							<span aria-hidden="true">⚠ </span>
							{errorMessage}
						</>
					)}
				</p>

				{/* Owners and Admins can rename the board */}
				{canManageMembers && (
					<form className="board-settings-add" onSubmit={handleRename}>
						<label htmlFor="board-name">Board name</label>
						<div className="board-settings-row">
							<input
								id="board-name"
								autoComplete="off"
								required
								value={boardName}
								onChange={(event) => setBoardName(event.target.value)}
							/>
							<button type="submit" className="board-settings-button" disabled={busy}>
								Rename
							</button>
						</div>
					</form>
				)}

				<section aria-labelledby="board-members-title">
					<h3 id="board-members-title">Members ({members.length})</h3>

					{canManageMembers && (
						<>
						{/*<form className="board-settings-add" onSubmit={handleAddMember}>*/}
						{/*	<label htmlFor="new-member-email">Add a member by email</label>*/}
						{/*	<div className="board-settings-row">*/}
						{/*		<input*/}
						{/*			id="new-member-email"*/}
						{/*			type="email"*/}
						{/*			autoComplete="off"*/}
						{/*			required*/}
						{/*			value={newMemberEmail}*/}
						{/*			onChange={(event) => setNewMemberEmail(event.target.value)}*/}
						{/*		/>*/}
						{/*		<button type="submit" className="board-settings-button" disabled={busy}>*/}
						{/*			Add*/}
						{/*		</button>*/}
						{/*	</div>*/}
						{/*</form>*/}
						<form className="board-settings-add" onSubmit={handleInvite}>
					<label htmlFor="invite-email">Invite by email</label>
					<div className="board-settings-row">
						<input
							id="invite-email"
							type="email"
							autoComplete="off"
							required
							value={inviteEmail}
							onChange={(event) => setInviteEmail(event.target.value)}
						/>
						<button type="submit" className="board-settings-button" disabled={busy}>
							Send invite
						</button>
					</div>
				</form>
				</>
					)}

					<ul className="board-members">
						{members.map((member) => {
							const isMe = member.userId === currentUserId;
							const roleOptions = isMe ? [] : assignableRoles(myRole, member.role);
							const canRemove = !isMe && canRemoveMember(myRole, member.role);

							return (
								<li key={member.userId} className="board-member">
									<div className="board-member-info">
										<span className="board-member-name">
											{member.username}
											{isMe && <span className="board-member-you"> (you)</span>}
										</span>
										<span className="board-member-email">{member.email}</span>
									</div>

									<div className="board-member-actions">
										{roleOptions.length > 0 ? (
											<select
												aria-label={`Role for ${member.username}`}
												value={member.role}
												disabled={busy}
												onChange={(event) => handleRoleChange(member, event.target.value as BoardRole)}
											>
												{roleOptions.map((role) => (
													<option key={role} value={role}>
														{ROLE_LABELS[role]}
													</option>
												))}
											</select>
										) : (
											<span className="role-badge">{ROLE_LABELS[member.role]}</span>
										)}

										{canRemove && (
											<button
												type="button"
												className="board-settings-button board-settings-danger"
												disabled={busy}
												onClick={() => handleRemove(member)}
												aria-label={`Remove ${member.username}`}
											>
												Remove
											</button>
										)}

										{isMe && !isOwner && (
											<button
												type="button"
												className="board-settings-button board-settings-danger"
												disabled={busy}
												onClick={handleLeave}
											>
												Leave board
											</button>
										)}

										{/* Only the Owner sees this, in their own row where non-owners see "Leave board" */}
										{isMe && isOwner && (
											<button
												type="button"
												className="board-settings-button board-settings-danger"
												disabled={busy}
												onClick={handleDeleteBoard}
											>
												Delete board
											</button>
										)}
									</div>
								</li>
							);
						})}
					</ul>
				</section>

				{isOwner && otherMembers.length > 0 && (
					<section aria-labelledby="transfer-ownership-title" className="board-settings-transfer">
						<h3 id="transfer-ownership-title">Transfer ownership</h3>
						<p className="board-settings-hint">
							A board has one owner. Transferring makes you an Admin.
						</p>
						<form onSubmit={handleTransferOwnership}>
							<label htmlFor="transfer-owner">New owner</label>
							<div className="board-settings-row">
								<select
									id="transfer-owner"
									required
									value={transferTargetId}
									onChange={(event) => setTransferTargetId(event.target.value)}
								>
									<option value="">Choose a member…</option>
									{otherMembers.map((member) => (
										<option key={member.userId} value={member.userId}>
											{member.username} ({ROLE_LABELS[member.role]})
										</option>
									))}
								</select>
								<button
									type="submit"
									className="board-settings-button board-settings-danger"
									disabled={busy || !transferTargetId}
								>
									Transfer ownership
								</button>
							</div>
						</form>
					</section>
				)}
			</div>
		</dialog>
	);
}

function articleFor(role: BoardRole): string {
	return role === "ADMIN" || role === "OWNER" ? "an" : "a";
}

export default BoardSettings;
