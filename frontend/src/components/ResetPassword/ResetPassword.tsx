import { useEffect, useState, type FormEvent } from "react";
import {
	checkResetLink,
	completePasswordReset,
	PasswordResetError,
	ResetLinkInvalidError,
	submitResetCode,
} from "../../api/passwordReset.ts";
import { meetsAllPasswordRules } from "../../helpers/password.ts";
import PasswordInput from "../PasswordInput/PasswordInput.tsx";
import PasswordRulesList from "../PasswordRulesList/PasswordRulesList.tsx";
import "../Login/LoginPage.css";

type ResetPasswordProps = {
	token: string;
	onFinished: (notice: string | null) => void;
};

type Stage = "checking" | "invalid" | "code" | "newPassword";

const UNREACHABLE = "Couldn't reach the server. Please try again.";

function ResetPassword({ token, onFinished }: ResetPasswordProps) {
	const [stage, setStage] = useState<Stage>("checking");
	const [invalidMessage, setInvalidMessage] = useState("");
	const [code, setCode] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	function showInvalidLink(err: unknown) {
		setInvalidMessage(err instanceof ResetLinkInvalidError ? err.message : UNREACHABLE);
		setStage("invalid");
	}

	useEffect(() => {
		checkResetLink(token)
			.then((status) => setStage(status.twoFactorRequired && !status.codeVerified ? "code" : "newPassword"))
			.catch(showInvalidLink);
	}, [token]);

	async function handleCode(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		try {
			await submitResetCode(token, code.trim());
			setStage("newPassword");
		} catch (err) {
			if (err instanceof ResetLinkInvalidError) {
				showInvalidLink(err);
				return;
			}
			setError(err instanceof PasswordResetError ? err.message : UNREACHABLE);
			setCode("");
		} finally {
			setSubmitting(false);
		}
	}

	async function handleNewPassword(event: FormEvent<HTMLFormElement>) {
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
			await completePasswordReset(token, password, confirmPassword);
			onFinished("Your password has been changed. Sign in with your new password.");
		} catch (err) {
			if (err instanceof ResetLinkInvalidError) {
				showInvalidLink(err);
				return;
			}
			setError(err instanceof PasswordResetError ? err.message : UNREACHABLE);
		} finally {
			setSubmitting(false);
		}
	}

	const errorMessage = (
		<p id="reset-password-error" className="login-error" role="alert">
			{error && (
				<>
					<span aria-hidden="true">⚠ </span>
					{error}
				</>
			)}
		</p>
	);

	const backToSignIn = (
		<p className="login-switch">
			<button type="button" className="link-button" onClick={() => onFinished(null)}>
				Back to sign in
			</button>
		</p>
	);

	if (stage === "checking") {
		return (
			<div className="login-card">
				<p className="login-hint" role="status">
					Checking your reset link…
				</p>
			</div>
		);
	}

	if (stage === "invalid") {
		return (
			<div className="login-card">
				<h1 className="login-title">Link not valid</h1>
				<p className="login-hint" role="alert">
					{invalidMessage}
				</p>
				{backToSignIn}
			</div>
		);
	}

	if (stage === "code") {
		return (
			<form className="login-card" onSubmit={handleCode}>
				<h1 className="login-title">Two-step verification</h1>

				<div className="login-field">
					<label htmlFor="reset-code">Authentication code</label>
					<p id="reset-code-hint" className="login-hint">
						Your account has two-step verification on. Enter the 6-digit code from your authenticator app, or one of your backup codes.
					</p>
					<input
						id="reset-code"
						type="text"
						autoComplete="one-time-code"
						spellCheck={false}
						required
						autoFocus
						maxLength={19}
						value={code}
						onChange={(event) => setCode(event.target.value)}
						aria-invalid={error !== null}
						aria-describedby={error ? "reset-code-hint reset-password-error" : "reset-code-hint"}
					/>
				</div>

				{errorMessage}

				<button type="submit" className="login-submit" disabled={submitting}>
					{submitting ? "Checking…" : "Verify"}
				</button>

				{backToSignIn}
			</form>
		);
	}

	return (
		<form className="login-card" onSubmit={handleNewPassword}>
			<h1 className="login-title">Choose a new password</h1>

			<div className="login-field">
				<label htmlFor="reset-new-password">New password</label>
				<PasswordInput
					id="reset-new-password"
					autoComplete="new-password"
					required
					autoFocus
					value={password}
					onChange={(event) => {
						setPassword(event.target.value);
						setError(null);
					}}
					aria-describedby="reset-password-rules"
				/>
				<PasswordRulesList id="reset-password-rules" password={password} />
			</div>

			<div className="login-field">
				<label htmlFor="reset-confirm-password">Confirm new password</label>
				<PasswordInput
					id="reset-confirm-password"
					autoComplete="new-password"
					required
					value={confirmPassword}
					onChange={(event) => {
						setConfirmPassword(event.target.value);
						setError(null);
					}}
				/>
			</div>

			{errorMessage}

			<button type="submit" className="login-submit" disabled={submitting}>
				{submitting ? "Saving…" : "Change password"}
			</button>

			{backToSignIn}
		</form>
	);
}

export default ResetPassword;
