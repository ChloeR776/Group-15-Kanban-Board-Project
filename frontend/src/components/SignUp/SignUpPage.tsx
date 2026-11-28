import { useState, type FormEvent } from "react";
import { SignUpError, signUp, type User } from "../../api/authentication.ts";
import { meetsAllPasswordRules, PASSWORD_RULES } from "../../helpers/password.ts";
import PasswordInput from "../PasswordInput/PasswordInput.tsx";
import "../Login/LoginPage.css";
import "./SignUpPage.css";

type SignUpPageProps = {
	onSignUp: (user: User) => void;
	onShowLogin: () => void;
};

function SignUpPage({ onSignUp, onShowLogin }: SignUpPageProps) {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	function changePassword(value: string) {
		setPassword(value);
		setError(null);
	}

	function changeConfirmPassword(value: string) {
		setConfirmPassword(value);
		setError(null);
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);

		if (!meetsAllPasswordRules(password)) {
			setError("Your password doesn't meet all the requirements.");
			return;
		}
		if (password !== confirmPassword) {
			setError("Passwords don't match.");
			return;
		}

		setSubmitting(true);
		try {
			const user = await signUp(email.trim(), password, confirmPassword);
			onSignUp(user);
		} catch (err) {
			if (err instanceof SignUpError) {
				setError(err.message);
			} else {
				setError("Couldn't reach the server. Please try again.");
			}
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<main className="login-page">
			<form className="login-card" onSubmit={handleSubmit}>
				<h1 className="login-title">Create account</h1>

				<div className="login-field">
					<label htmlFor="sign-up-email">Email</label>
					<input
						id="sign-up-email"
						type="email"
						autoComplete="email"
						required
						autoFocus
						value={email}
						onChange={(event) => setEmail(event.target.value)}
					/>
				</div>

				<div className="login-field">
					<label htmlFor="sign-up-password">Password</label>
					<PasswordInput
						id="sign-up-password"
						autoComplete="new-password"
						required
						value={password}
						onChange={(event) => changePassword(event.target.value)}
						aria-describedby="sign-up-rules"
					/>
					<ul id="sign-up-rules" className="password-rules">
						{PASSWORD_RULES.map((rule) => {
							const met = rule.isMet(password);
							return (
								<li key={rule.label} className={met ? "password-rule met" : "password-rule"}>
									<span aria-hidden="true">{met ? "✓" : "•"}</span> {rule.label}
									<span className="visually-hidden">{met ? " (done)" : " (needed)"}</span>
								</li>
							);
						})}
					</ul>
				</div>

				<div className="login-field">
					<label htmlFor="sign-up-confirm">Confirm password</label>
					<PasswordInput
						id="sign-up-confirm"
						autoComplete="new-password"
						required
						value={confirmPassword}
						onChange={(event) => changeConfirmPassword(event.target.value)}
					/>
				</div>

				<p className="login-error" role="alert">
					{error && (
						<>
							<span aria-hidden="true">⚠ </span>
							{error}
						</>
					)}
				</p>

				<button type="submit" className="login-submit" disabled={submitting}>
					{submitting ? "Creating account…" : "Create account"}
				</button>

				<p className="login-switch">
					Already have an account?{" "}
					<button type="button" className="link-button" onClick={onShowLogin}>
						Sign in
					</button>
				</p>
			</form>
		</main>
	);
}

export default SignUpPage;
