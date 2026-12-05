import { getCurrentUser } from "./authentication.ts";

export type BoardRole = "GUEST" | "DEVELOPER" | "ADMIN" | "OWNER";

export type BoardSummary = {
	id: number;
	name: string;
	role: BoardRole;
};

export type BoardDetails = BoardSummary & {
	presentationLink: string | null;
	demoLink: string | null;
	reportLink: string | null;
	documentationLink: string | null;
};

export type BoardMember = {
	userId: number;
	username: string;
	email: string;
	role: BoardRole;
};

export const ROLE_LABELS: Record<BoardRole, string> = {
	GUEST: "Guest",
	DEVELOPER: "Developer",
	ADMIN: "Admin",
	OWNER: "Owner",
};

const ROLE_RANK: Record<BoardRole, number> = {
	GUEST: 0,
	DEVELOPER: 1,
	ADMIN: 2,
	OWNER: 3,
};

const ADMIN_MANAGEABLE_ROLES: BoardRole[] = ["GUEST", "DEVELOPER"];

export function hasRoleAtLeast(role: BoardRole, minimum: BoardRole): boolean {
	return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

export function assignableRoles(actorRole: BoardRole, targetRole: BoardRole): BoardRole[] {
	if (targetRole === "OWNER") {
		return [];
	}
	if (actorRole === "OWNER") {
		return ["GUEST", "DEVELOPER", "ADMIN"];
	}
	if (actorRole === "ADMIN" && ADMIN_MANAGEABLE_ROLES.includes(targetRole)) {
		return ADMIN_MANAGEABLE_ROLES;
	}
	return [];
}

export function canRemoveMember(actorRole: BoardRole, targetRole: BoardRole): boolean {
	if (targetRole === "OWNER") {
		return false;
	}
	if (actorRole === "OWNER") {
		return true;
	}
	return actorRole === "ADMIN" && ADMIN_MANAGEABLE_ROLES.includes(targetRole);
}

export class ApiError extends Error {
	status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
	const response = await fetch(`/api${path}`, {
		...options,
		headers: { "Content-Type": "application/json", ...options.headers },
	});

	if (!response.ok) {
		const body = await response.json().catch(() => null);
		throw new ApiError(body?.message ?? `Request failed (${response.status})`, response.status);
	}

	const text = await response.text();
	return (text ? JSON.parse(text) : undefined) as T;
}

export function getBoards(): Promise<BoardSummary[]> {
	return request("/boards");
}

// Creates a board; the backend makes the current user its Owner
export function createBoard(name: string): Promise<BoardSummary> {
	return request("/boards", {
		method: "POST",
		body: JSON.stringify({ name }),
	});
}

// Renames a board; only Owners and Admins are allowed
export function renameBoard(boardId: number, name: string): Promise<BoardSummary> {
	return request(`/boards/${boardId}`, {
		method: "PATCH",
		body: JSON.stringify({ name }),
	});
}

// Deletes a board with its tasks and members; only the Owner is allowed
// The code is only needed when the Owner has 2FA turned on
export function deleteBoard(boardId: number, code?: string): Promise<void> {
	return request(`/boards/${boardId}`, {
		method: "DELETE",
		body: code ? JSON.stringify({ code }) : undefined,
	});
}

// Asks the user to confirm deleting a board, and for their 2FA code if they have it turned on.
// Shared by the board list and Board settings. Returns null if they cancel
export async function confirmDeleteBoard(boardName: string): Promise<{ code?: string } | null> {
	if (!window.confirm(`Delete ${boardName}? This permanently removes all its tasks and members.`)) {
		return null;
	}

	const user = await getCurrentUser();
	if (!user?.twoFactorEnabled) {
		return {};
	}

	const code = window.prompt("Enter the 6-digit code from your authenticator app, or a backup code, to delete this board.");
	return code === null ? null : { code: code.trim() };
}

export function getBoard(boardId: number): Promise<BoardDetails> {
	return request(`/boards/${boardId}`);
}

export function getMembers(boardId: number): Promise<BoardMember[]> {
	return request(`/boards/${boardId}/members`);
}

export function addMember(boardId: number, email: string): Promise<BoardMember> {
	return request(`/boards/${boardId}/members`, {
		method: "POST",
		body: JSON.stringify({ email }),
	});
}

export function changeMemberRole(boardId: number, userId: number, role: BoardRole): Promise<BoardMember> {
	return request(`/boards/${boardId}/members/${userId}`, {
		method: "PATCH",
		body: JSON.stringify({ role }),
	});
}

export function removeMember(boardId: number, userId: number): Promise<void> {
	return request(`/boards/${boardId}/members/${userId}`, { method: "DELETE" });
}

export function transferOwnership(boardId: number, userId: number): Promise<BoardMember[]> {
	return request(`/boards/${boardId}/members/transfer-ownership`, {
		method: "POST",
		body: JSON.stringify({ userId }),
	});
}

export async function inviteMember(boardId: number, email: string): Promise<void> {
	return request(`/boards/${boardId}/invitations`, {
		method: "POST",
		body: JSON.stringify({ email }),
	});
}

export async function acceptInvitation(token: string): Promise<void> {
	return request(`/invitations/${token}/accept`, {
		method: "POST",
	});
}

export type DeliverableLinks = Pick<
	BoardDetails,
	"presentationLink" | "demoLink" | "reportLink" | "documentationLink"
>;

export function updateDeliverableLinks(boardId: number, links: DeliverableLinks): Promise<BoardDetails> {
	return request(`/boards/${boardId}/links`, {
		method: "PUT",
		body: JSON.stringify(links),
	});
}
