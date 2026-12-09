export type ResetLinkStatus = {
	twoFactorRequired: boolean;
	codeVerified: boolean;
};

export class PasswordResetError extends Error {}

export class ResetLinkInvalidError extends Error {}

const BASE_URL = "/api/authentication/password-reset";

async function post(path: string, body: object): Promise<Response> {
	const response = await fetch(`${BASE_URL}${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

	if (response.ok) {
		return response;
	}

	const problem = await response.json().catch(() => null);
	const message = problem?.message ?? "Something went wrong. Please try again.";
	if (response.status === 404) {
		throw new ResetLinkInvalidError(message);
	}
	if (response.status === 400 || response.status === 403 || response.status === 409 || response.status === 429) {
		throw new PasswordResetError(message);
	}
	throw new Error(`Password reset request failed (${response.status})`);
}

export async function requestPasswordReset(email: string): Promise<string> {
	const response = await post("", { email });
	const body = await response.json();
	return body.message;
}

export async function checkResetLink(token: string): Promise<ResetLinkStatus> {
	const response = await post("/check", { token });
	return response.json();
}

export async function submitResetCode(token: string, code: string): Promise<void> {
	await post("/code", { token, code });
}

export async function completePasswordReset(token: string, password: string, confirmPassword: string): Promise<void> {
	await post("/complete", { token, password, confirmPassword });
}
