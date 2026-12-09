export class EmailVerificationError extends Error {}

export class VerificationLinkInvalidError extends Error {}

const BASE_URL = "/api/authentication/email-verification";

async function post(path: string, body?: object): Promise<Response> {
	const response = await fetch(`${BASE_URL}${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: body ? JSON.stringify(body) : undefined,
	});

	if (response.ok) {
		return response;
	}

	const problem = await response.json().catch(() => null);
	const message = problem?.message ?? "Something went wrong. Please try again.";
	if (response.status === 404) {
		throw new VerificationLinkInvalidError(message);
	}
	if (response.status === 409 || response.status === 429) {
		throw new EmailVerificationError(message);
	}
	throw new Error(`Email verification request failed (${response.status})`);
}

export async function resendVerificationEmail(): Promise<string> {
	const response = await post("");
	const body = await response.json();
	return body.message;
}

export async function confirmEmail(token: string): Promise<void> {
	await post("/confirm", { token });
}
