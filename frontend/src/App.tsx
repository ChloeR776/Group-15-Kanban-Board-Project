import { useEffect, useState } from "react";
import DarkMode from "./components/DarkMode/DarkMode.tsx";
import BoardList from "./components/BoardList/BoardList.tsx";
import BoardPage from "./components/BoardPage/BoardPage.tsx";
import LoginPage from "./components/Login/LoginPage.tsx";
import SignUpPage from "./components/SignUp/SignUpPage.tsx";
import AccountButton from "./components/AccountButton/AccountButton.tsx";
import AccountPage from "./components/AccountPage/AccountPage.tsx";
import { getCurrentUser, logout, type User } from "./api/authentication.ts";

function App() {
	const [user, setUser] = useState<User | null>(null);
	const [checkingSession, setCheckingSession] = useState(true);
	const [selectedBoardId, setSelectedBoardId] = useState<number | null>(null);
	const [showingSignUp, setShowingSignUp] = useState(false);
	const [showingAccount, setShowingAccount] = useState(false);

	useEffect(() => {
		getCurrentUser()
			.then(setUser)
			.finally(() => setCheckingSession(false));
	}, []);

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
						<BoardList onOpenBoard={setSelectedBoardId} />
					) : (
						<BoardPage
							boardId={selectedBoardId}
							currentUserId={user.userId}
							onBack={() => setSelectedBoardId(null)}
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
