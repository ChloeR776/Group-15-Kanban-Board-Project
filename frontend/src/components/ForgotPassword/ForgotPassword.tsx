import { useState, type FormEvent } from "react";
import { PasswordResetError, requestPasswordReset } from "../../api/passwordReset.ts";
import "../Login/LoginPage.css";

type ForgotPasswordProps = {
	initialEmail: string;
	onBack: () => void;
};

function ForgotPassword({ initialEmail, onBack }: ForgotPasswordProps) {
	const [email, setEmail] = useState(initialEmail);
	const [sentMessage, setSentMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		try {
			setSentMessage(await requestPasswordReset(email.trim()));
		} catch (err) {
			setError(err instanceof PasswordResetError ? err.message : "Couldn't reach the server. Please try again.");
		} finally {
			setSubmitting(false);
		}
	}

	if (sentMessage) {
		return (
			<div className="login-card">
				<h1 className="login-title">Check your email</h1>
				<p className="login-hint" role="status">
					{sentMessage} The link expires in 30 minutes.
				</p>
				<p className="login-switch">
					<button type="button" className="link-button" onClick={onBack}>
						Back to sign in
					</button>
				</p>
			</div>
		);
	}

	return (
		<form className="login-card" onSubmit={handleSubmit}>
			<h1 className="login-title">Reset your password</h1>
			<p id="forgot-password-hint" className="login-hint">
				Enter the email address for your account and we'll send you a link to choose a new password.
			</p>

			<div className="login-field">
				<label htmlFor="forgot-password-email">Email</label>
				<input
					id="forgot-password-email"
					type="email"
					autoComplete="email"
					required
					autoFocus
					value={email}
					onChange={(event) => setEmail(event.target.value)}
					aria-invalid={error !== null}
					aria-describedby={error ? "forgot-password-hint forgot-password-error" : "forgot-password-hint"}
				/>
			</div>

			<p id="forgot-password-error" className="login-error" role="alert">
				{error && (
					<>
						<span aria-hidden="true">⚠ </span>
						{error}
					</>
				)}
			</p>

			<button type="submit" className="login-submit" disabled={submitting}>
				{submitting ? "Sending…" : "Send reset link"}
			</button>

			<p className="login-switch">
				<button type="button" className="link-button" onClick={onBack}>
					Back to sign in
				</button>
			</p>
		</form>
	);
}

export default ForgotPassword;
