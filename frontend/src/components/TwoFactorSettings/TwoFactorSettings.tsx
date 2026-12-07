import { useState, type FormEvent } from "react";
import {
	disableTwoFactor,
	enableTwoFactor,
	startTwoFactorSetup,
	TwoFactorError,
	type TwoFactorSetup,
} from "../../api/twoFactor.ts";
import PasswordInput from "../PasswordInput/PasswordInput.tsx";

type TwoFactorSettingsProps = {
	enabled: boolean;
	onChange: (enabled: boolean) => void;
};

type Stage = "overview" | "confirmingPassword" | "scanning" | "savingBackupCodes" | "turningOff";

function messageFor(err: unknown) {
	return err instanceof TwoFactorError ? err.message : "Couldn't reach the server. Please try again.";
}

function groupedSecret(secret: string) {
	return secret.match(/.{1,4}/g)?.join(" ") ?? secret;
}

function TwoFactorSettings({ enabled, onChange }: TwoFactorSettingsProps) {
	const [stage, setStage] = useState<Stage>("overview");
	const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
	const [backupCodes, setBackupCodes] = useState<string[]>([]);
	const [code, setCode] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	function backToOverview() {
		setStage("overview");
		setSetup(null);
		setCode("");
		setPassword("");
		setError(null);
	}

	async function beginSetup(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setBusy(true);
		try {
			setSetup(await startTwoFactorSetup(password));
			setPassword("");
			setStage("scanning");
		} catch (err) {
			setError(messageFor(err));
			setPassword("");
		} finally {
			setBusy(false);
		}
	}

	async function confirmSetup(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setBusy(true);
		try {
			setBackupCodes(await enableTwoFactor(code.trim()));
			setCode("");
			setSetup(null);
			setStage("savingBackupCodes");
			onChange(true);
		} catch (err) {
			setError(messageFor(err));
			setCode("");
		} finally {
			setBusy(false);
		}
	}

	async function turnOff(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setBusy(true);
		try {
			await disableTwoFactor(password, code.trim());
			backToOverview();
			onChange(false);
		} catch (err) {
			setError(messageFor(err));
			setCode("");
		} finally {
			setBusy(false);
		}
	}

	const errorMessage = (
		<p id="two-factor-error" className="account-error" role="alert">
			{error && (
				<>
					<span aria-hidden="true">⚠ </span>
					{error}
				</>
			)}
		</p>
	);

	return (
		<section className="account-section" aria-labelledby="two-factor-heading">
			<h2 id="two-factor-heading">Two-step verification</h2>

			{stage === "overview" && (
				<>
					<p className="account-status">
						Status: <strong>{enabled ? "On" : "Off"}</strong>
					</p>
					<p className="account-hint">
						{enabled
							? "You'll need a code from your authenticator app each time you sign in."
							: "Add an extra layer of security by asking for a code from an authenticator app when you sign in."}
					</p>
					{errorMessage}
					{enabled ? (
						<button type="button" className="account-button-secondary account-danger" onClick={() => setStage("turningOff")}>
							Turn off
						</button>
					) : (
						<button type="button" className="account-button-primary" onClick={() => setStage("confirmingPassword")}>
							Turn on
						</button>
					)}
				</>
			)}

			{stage === "confirmingPassword" && (
				<form className="account-form" onSubmit={beginSetup}>
					<p className="account-hint">Confirm it's you to turn on two-step verification.</p>
					<label htmlFor="setup-password">Password</label>
					<PasswordInput
						id="setup-password"
						autoComplete="current-password"
						required
						value={password}
						onChange={(event) => setPassword(event.target.value)}
					/>
					{errorMessage}
					<div className="account-actions">
						<button type="submit" className="account-button-primary" disabled={busy}>
							{busy ? "Checking…" : "Continue"}
						</button>
						<button type="button" className="account-button-secondary" onClick={backToOverview}>
							Cancel
						</button>
					</div>
				</form>
			)}

			{stage === "scanning" && setup && (
				<form className="account-form" onSubmit={confirmSetup}>
					<ol className="account-steps">
						<li>
							Scan this QR code with an authenticator app, such as Google Authenticator or Microsoft Authenticator.
							<img className="account-qr" src={setup.qrCode} alt="QR code for setting up your authenticator app" width={200} height={200} />
							<p className="account-hint">
								Can't scan it? Enter this key instead:{" "}
								<code className="account-secret">{groupedSecret(setup.secret)}</code>
							</p>
						</li>
						<li>
							<label htmlFor="setup-code">Enter the 6-digit code your app shows</label>
							<input
								id="setup-code"
								type="text"
								inputMode="numeric"
								autoComplete="one-time-code"
								maxLength={7}
								required
								value={code}
								onChange={(event) => setCode(event.target.value)}
								aria-invalid={error !== null}
								aria-describedby={error ? "two-factor-error" : undefined}
							/>
						</li>
					</ol>
					{errorMessage}
					<div className="account-actions">
						<button type="submit" className="account-button-primary" disabled={busy}>
							{busy ? "Checking…" : "Confirm"}
						</button>
						<button type="button" className="account-button-secondary" onClick={backToOverview}>
							Cancel
						</button>
					</div>
				</form>
			)}

			{stage === "savingBackupCodes" && (
				<>
					<p className="account-status">
						<span aria-hidden="true">✓ </span>Two-step verification is now on.
					</p>
					<p className="account-hint">
						Save these backup codes somewhere safe. If you lose your phone, you can use each one once to sign in.
						You won't be able to see them again.
					</p>
					<ul className="account-backup-codes" aria-label="Backup codes">
						{backupCodes.map((backupCode) => (
							<li key={backupCode}>
								<code>{backupCode}</code>
							</li>
						))}
					</ul>
					<div className="account-actions">
						<button type="button" className="account-button-primary" onClick={backToOverview}>
							I've saved my codes
						</button>
					</div>
				</>
			)}

			{stage === "turningOff" && (
				<form className="account-form" onSubmit={turnOff}>
					<p className="account-hint">Confirm it's you to turn off two-step verification.</p>
					<label htmlFor="disable-password">Password</label>
					<PasswordInput
						id="disable-password"
						autoComplete="current-password"
						required
						value={password}
						onChange={(event) => setPassword(event.target.value)}
					/>
					<label htmlFor="disable-code">Authentication or backup code</label>
					<input
						id="disable-code"
						type="text"
						autoComplete="one-time-code"
						spellCheck={false}
						maxLength={19}
						required
						value={code}
						onChange={(event) => setCode(event.target.value)}
						aria-invalid={error !== null}
						aria-describedby={error ? "two-factor-error" : undefined}
					/>
					{errorMessage}
					<div className="account-actions">
						<button type="submit" className="account-button-secondary account-danger" disabled={busy}>
							{busy ? "Turning off…" : "Turn off two-step verification"}
						</button>
						<button type="button" className="account-button-secondary" onClick={backToOverview}>
							Cancel
						</button>
					</div>
				</form>
			)}
		</section>
	);
}

export default TwoFactorSettings;
