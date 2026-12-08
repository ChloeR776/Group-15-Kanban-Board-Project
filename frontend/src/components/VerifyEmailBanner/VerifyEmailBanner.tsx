import { useState } from "react";
import { EmailVerificationError, resendVerificationEmail } from "../../api/emailVerification.ts";
import "./VerifyEmailBanner.css";

export type VerificationResult = { verified: boolean; message: string };

type VerifyEmailBannerProps = {
	email?: string;
	needsVerifying: boolean;
	result: VerificationResult | null;
	onDismissResult: () => void;
};

function VerifyEmailBanner({ email, needsVerifying, result, onDismissResult }: VerifyEmailBannerProps) {
	const [resendMessage, setResendMessage] = useState<string | null>(null);
	const [resendFailed, setResendFailed] = useState(false);
	const [sending, setSending] = useState(false);

	async function handleResend() {
		setSending(true);
		setResendMessage(null);
		try {
			setResendMessage(await resendVerificationEmail());
			setResendFailed(false);
		} catch (err) {
			setResendMessage(err instanceof EmailVerificationError ? err.message : "Couldn't reach the server. Please try again.");
			setResendFailed(true);
		} finally {
			setSending(false);
		}
	}

	if (result && (result.verified || !needsVerifying)) {
		return (
			<div className={result.verified ? "verify-banner verify-banner-success" : "verify-banner verify-banner-problem"} role="status">
				<p className="verify-banner-text">
					<span aria-hidden="true">{result.verified ? "✓ " : "⚠ "}</span>
					{result.message}
				</p>
				<button type="button" className="link-button" onClick={onDismissResult}>
					Dismiss
				</button>
			</div>
		);
	}

	if (!needsVerifying) {
		return null;
	}

	return (
		<div className="verify-banner verify-banner-problem" role="status">
			<div>
				<p className="verify-banner-text">
					{result ? result.message + " " : ""}
					Verify your email address{email ? ` (${email})` : ""} to create boards and manage members. Check your inbox for the link.
				</p>
				{resendMessage && (
					<p className={resendFailed ? "verify-banner-text verify-banner-error" : "verify-banner-text"} role="alert">
						{resendMessage}
					</p>
				)}
			</div>
			<button type="button" className="button" onClick={handleResend} disabled={sending}>
				{sending ? "Sending…" : "Resend email"}
			</button>
		</div>
	);
}

export default VerifyEmailBanner;
