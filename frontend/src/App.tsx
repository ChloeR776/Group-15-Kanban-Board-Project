import { useEffect, useState } from "react";
import DarkMode from "./components/DarkMode/DarkMode.tsx";
import BoardList from "./components/BoardList/BoardList.tsx";
import BoardPage from "./components/BoardPage/BoardPage.tsx";
import LoginPage from "./components/Login/LoginPage.tsx";
import SignUpPage from "./components/SignUp/SignUpPage.tsx";
import AccountButton from "./components/AccountButton/AccountButton.tsx";
import AccountPage from "./components/AccountPage/AccountPage.tsx";
import { getCurrentUser, logout, type User } from "./api/authentication.ts";
import { acceptInvitation } from "./api/boards.ts";
import { ApiError } from "./api/boards.ts";

function App() {
	const [user, setUser] = useState<User | null>(null);
	const [checkingSession, setCheckingSession] = useState(true);
	const [selectedBoardId, setSelectedBoardId] = useState<number | null>(null);
	// Set when a board has just been created, so its settings open straight away
	const [openNewBoardSettings, setOpenNewBoardSettings] = useState(false);
	const [showingSignUp, setShowingSignUp] = useState(false);
	const [showingAccount, setShowingAccount] = useState(false);
	const [inviteMessage, setInviteMessage] = useState<string | null>(null);
	const [boardListKey, setBoardListKey] = useState(0);

	useEffect(() => {
		getCurrentUser()
			.then(setUser)
			.finally(() => setCheckingSession(false));
	}, []);

	useEffect(() => {
		const match = window.location.pathname.match(/^\/invite\/([^/]+)$/);
		if (match) {
			sessionStorage.setItem("pendingInvite", match[1]);
			window.history.replaceState(null, "", "/");
		}
	}, []);

	useEffect(() => {
		if (!user) return;
		const token = sessionStorage.getItem("pendingInvite");
		if (!token) return;
		sessionStorage.removeItem("pendingInvite");

		acceptInvitation(token)
			.then(() => {
				setInviteMessage("Invitation accepted. You've been added to the board.");
				setBoardListKey((k) => k + 1);
			})
			.catch((err) => {
				if (err instanceof ApiError && err.status === 403) {
					setInviteMessage("This invitation was sent to a different email address. Log in with that account.");
				} else {
					setInviteMessage("This invitation is invalid, expired or already used.");
				}
			});
	}, [user]);

	// Opens a board. Settings only open by themselves for a board that was just created
	function openBoard(boardId: number, justCreated = false) {
		setOpenNewBoardSettings(justCreated);
		setSelectedBoardId(boardId);
	}

	async function handleLogout() {
		await logout();
		setSelectedBoardId(null);
		setShowingSignUp(false);
		setShowingAccount(false);
		setUser(null);
	}

	if (checkingSession) {
		return null;
	}

	return (
		<div>
			<DarkMode />
			{user ? (
				<>
					<AccountButton onClick={() => setShowingAccount(true)} />
					<button className="button" onClick={handleLogout}>
						Log out ({user.username})
					</button>
					{showingAccount ? (
						<AccountPage user={user} onBack={() => setShowingAccount(false)} onUserChange={setUser} />
					) : selectedBoardId === null ? (
						<BoardList onOpenBoard={openBoard} />
					) : (
						<BoardPage
							boardId={selectedBoardId}
							currentUserId={user.userId}
							onBack={() => setSelectedBoardId(null)}
							openSettingsOnLoad={openNewBoardSettings}
						/>
					)}
				</>
			) : showingSignUp ? (
				<SignUpPage onSignUp={setUser} onShowLogin={() => setShowingSignUp(false)} />
			) : (
				<LoginPage onLogin={setUser} onShowSignUp={() => setShowingSignUp(true)} />
			)}
		</div>
	);
}

export default App;
