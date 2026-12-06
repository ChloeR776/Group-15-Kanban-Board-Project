import { useState, type FormEvent } from "react";
import { InvalidCredentialsError, login, type User } from "../../api/authentication.ts";
import PasswordInput from "../PasswordInput/PasswordInput.tsx";
import TwoFactorLogin from "../TwoFactorLogin/TwoFactorLogin.tsx";
import ForgotPassword from "../ForgotPassword/ForgotPassword.tsx";
import "./LoginPage.css";

type LoginPageProps = {
	onLogin: (user: User) => void;
	onShowSignUp: () => void;
	notice?: string | null;
};

function LoginPage({ onLogin, onShowSignUp, notice = null }: LoginPageProps) {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [needsCode, setNeedsCode] = useState(false);
	const [forgotPassword, setForgotPassword] = useState(false);

	function backToPassword() {
		setNeedsCode(false);
		setPassword("");
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		try {
			const result = await login(email.trim(), password);
			if (result.status === "twoFactorRequired") {
				setNeedsCode(true);
			} else {
				onLogin(result.user);
			}
		} catch (err) {
			if (err instanceof InvalidCredentialsError) {
				setError(err.message);
			} else {
				setError("Couldn't reach the server. Please try again.");
			}
			setPassword("");
		} finally {
			setSubmitting(false);
		}
	}

	if (needsCode) {
		return (
			<main className="login-page">
				<TwoFactorLogin onLogin={onLogin} onCancel={backToPassword} />
			</main>
		);
	}

	if (forgotPassword) {
		return (
			<main className="login-page">
				<ForgotPassword initialEmail={email.trim()} onBack={() => setForgotPassword(false)} />
			</main>
		);
	}

	return (
		<main className="login-page">
			<form className="login-card" onSubmit={handleSubmit}>
				<h1 className="login-title">Sign in</h1>

				{notice && (
					<p className="login-notice" role="status">
						<span aria-hidden="true">✓ </span>
						{notice}
					</p>
				)}

				<div className="login-field">
					<label htmlFor="login-email">Email</label>
					<input
						id="login-email"
						type="email"
						autoComplete="email"
						required
						autoFocus
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						aria-invalid={error !== null}
						aria-describedby={error ? "login-error" : undefined}
					/>
				</div>

				<div className="login-field">
					<label htmlFor="login-password">Password</label>
					<PasswordInput
						id="login-password"
						autoComplete="current-password"
						required
						value={password}
						onChange={(event) => setPassword(event.target.value)}
						aria-invalid={error !== null}
						aria-describedby={error ? "login-error" : undefined}
					/>
					<button type="button" className="link-button login-forgot" onClick={() => setForgotPassword(true)}>
						Forgot password?
					</button>
				</div>

				<p id="login-error" className="login-error" role="alert">
					{error && (
						<>
							<span aria-hidden="true">⚠ </span>
							{error}
						</>
					)}
				</p>

				<button type="submit" className="login-submit" disabled={submitting}>
					{submitting ? "Signing in…" : "Sign in"}
				</button>

				<p className="login-switch">
					Don't have an account?{" "}
					<button type="button" className="link-button" onClick={onShowSignUp}>
						Create account
					</button>
				</p>
			</form>
		</main>
	);
}

export default LoginPage;
