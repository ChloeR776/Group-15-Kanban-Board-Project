export type TwoFactorSetup = {
	secret: string;
	qrCode: string;
};

export class TwoFactorError extends Error {}

const BASE_URL = "/api/authentication/two-factor";

async function post(path: string, body?: object): Promise<Response> {
	const response = await fetch(`${BASE_URL}${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body ?? {}),
	});

	if (response.status === 400 || response.status === 409 || response.status === 429) {
		const problem = await response.json().catch(() => null);
		throw new TwoFactorError(problem?.message ?? "Something went wrong. Please try again.");
	}
	if (!response.ok) {
		throw new Error(`Two-step verification request failed (${response.status})`);
	}

	return response;
}

export async function startTwoFactorSetup(password: string): Promise<TwoFactorSetup> {
	const response = await post("/setup", { password });
	return response.json();
}

export async function enableTwoFactor(code: string): Promise<string[]> {
	const response = await post("/enable", { code });
	const body = await response.json();
	return body.recoveryCodes;
}

export async function disableTwoFactor(password: string, code: string): Promise<void> {
	await post("/disable", { password, code });
}
