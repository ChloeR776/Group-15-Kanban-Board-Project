import { useState, type FormEvent } from "react";
import { LoginCodeError, LoginExpiredError, submitLoginCode, type User } from "../../api/authentication.ts";
import "../Login/LoginPage.css";

type TwoFactorLoginProps = {
	onLogin: (user: User) => void;
	onCancel: () => void;
};

function TwoFactorLogin({ onLogin, onCancel }: TwoFactorLoginProps) {
	const [code, setCode] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		try {
			onLogin(await submitLoginCode(code.trim()));
		} catch (err) {
			if (err instanceof LoginExpiredError) {
				onCancel();
				return;
			}
			if (err instanceof LoginCodeError) {
				setError(err.message);
			} else {
				setError("Couldn't reach the server. Please try again.");
			}
			setCode("");
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<form className="login-card" onSubmit={handleSubmit}>
			<h1 className="login-title">Two-step verification</h1>

			<div className="login-field">
				<label htmlFor="login-code">Authentication code</label>
				<p id="login-code-hint" className="login-hint">
					Enter the 6-digit code from your authenticator app, or one of your backup codes.
				</p>
				<input
					id="login-code"
					type="text"
					autoComplete="one-time-code"
					spellCheck={false}
					required
					autoFocus
					maxLength={19}
					value={code}
					onChange={(event) => setCode(event.target.value)}
					aria-invalid={error !== null}
					aria-describedby={error ? "login-code-hint login-code-error" : "login-code-hint"}
				/>
			</div>

			<p id="login-code-error" className="login-error" role="alert">
				{error && (
					<>
						<span aria-hidden="true">⚠ </span>
						{error}
					</>
				)}
			</p>

			<button type="submit" className="login-submit" disabled={submitting}>
				{submitting ? "Checking…" : "Verify"}
			</button>

			<p className="login-switch">
				<button type="button" className="link-button" onClick={onCancel}>
					Back to sign in
				</button>
			</p>
		</form>
	);
}

export default TwoFactorLogin;
