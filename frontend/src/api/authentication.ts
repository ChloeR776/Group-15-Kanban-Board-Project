export type User = {
	userId: number;
	username: string;
	email?: string;
	emailVerified?: boolean;
};

export class InvalidCredentialsError extends Error {}

export class SignUpError extends Error {}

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

export async function signUp(email: string, password: string, confirmPassword: string): Promise<User> {
	const response = await fetch(`${BASE_URL}/sign-up`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ email, password, confirmPassword }),
	});

	if (response.status === 400 || response.status === 409) {
		const body = await response.json().catch(() => null);
		throw new SignUpError(body?.message ?? "Couldn't create your account.");
	}
	if (!response.ok) {
		throw new Error(`Sign up failed (${response.status})`);
	}

	return response.json();
}

export async function logout(): Promise<void> {
	await fetch(`${BASE_URL}/logout`, { method: "POST" });
}
