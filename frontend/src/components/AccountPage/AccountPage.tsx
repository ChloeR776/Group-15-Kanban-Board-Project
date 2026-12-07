import type { User } from "../../api/authentication.ts";
import TwoFactorSettings from "../TwoFactorSettings/TwoFactorSettings.tsx";
import "./AccountPage.css";

type AccountPageProps = {
	user: User;
	onBack: () => void;
	onUserChange: (user: User) => void;
};

function AccountPage({ user, onBack, onUserChange }: AccountPageProps) {
	return (
		<main className="account-page">
			<button type="button" className="account-back" onClick={onBack}>
				<span aria-hidden="true">← </span>Back
			</button>

			<h1 className="account-title">Account</h1>

			<section className="account-section" aria-labelledby="account-details-heading">
				<h2 id="account-details-heading">Your details</h2>
				<p>
					<span className="account-label">Email</span> {user.email ?? user.username}
				</p>
			</section>

			<TwoFactorSettings
				enabled={user.twoFactorEnabled ?? false}
				onChange={(twoFactorEnabled) => onUserChange({ ...user, twoFactorEnabled })}
			/>
		</main>
	);
}

export default AccountPage;
