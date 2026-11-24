export type User = {
	userId: number;
	username: string;
	email?: string;
};

export class InvalidCredentialsError extends Error {}

const BASE_URL = "/api/authentication";

export async function getCurrentUser(): Promise<User | null> {
	try {
		const response = await fetch(`${BASE_URL}/me`);
		return response.ok ? await response.json() : null;
	} catch {
		return null;
	}
}

export async function login(email: string, password: string): Promise<User> {
	const response = await fetch(`${BASE_URL}/login`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ email, password }),
	});

	if (response.status === 401) {
		throw new InvalidCredentialsError("Incorrect email or password.");
	}
	if (!response.ok) {
		throw new Error(`Login failed (${response.status})`);
	}

	return response.json();
}

export async function logout(): Promise<void> {
	await fetch(`${BASE_URL}/logout`, { method: "POST" });
}
