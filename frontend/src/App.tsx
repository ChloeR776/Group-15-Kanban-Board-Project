import { useEffect, useState } from "react";
import DarkMode from "./components/DarkMode/DarkMode.tsx";
import KanbanBoard from "./components/KanbanBoard.tsx";
import LoginPage from "./components/Login/LoginPage.tsx";
import { getCurrentUser, logout, type User } from "./api/authentication.ts";

function App() {
	const [user, setUser] = useState<User | null>(null);
	const [checkingSession, setCheckingSession] = useState(true);

	useEffect(() => {
		getCurrentUser()
			.then(setUser)
			.finally(() => setCheckingSession(false));
	}, []);

	async function handleLogout() {
		await logout();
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
					<button className="button" onClick={handleLogout}>
						Log out ({user.username})
					</button>
					<KanbanBoard />
				</>
			) : (
				<LoginPage onLogin={setUser} />
			)}
		</div>
	);
}

export default App;
