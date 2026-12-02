import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	acceptInvitation,
	ApiError,
	assignableRoles,
	canRemoveMember,
	getBoards,
	hasRoleAtLeast,
	inviteMember,
	removeMember,
} from "./boards.ts";

describe("boards", () => {
	it("ranksRolesInOrder", () => {
		expect(hasRoleAtLeast("OWNER", "ADMIN")).toBe(true);
		expect(hasRoleAtLeast("GUEST", "DEVELOPER")).toBe(false);
	});

	it("ownerCanAssignAdmin", () => {
		expect(assignableRoles("OWNER", "GUEST")).toEqual(["GUEST", "DEVELOPER", "ADMIN"]);
	});

	it("adminOnlyAssignsGuestOrDeveloper", () => {
		expect(assignableRoles("ADMIN", "DEVELOPER")).toEqual(["GUEST", "DEVELOPER"]);
	});

	it("adminCannotChangeAdmin", () => {
		expect(assignableRoles("ADMIN", "ADMIN")).toEqual([]);
	});

	it("ownerRoleCannotBeChanged", () => {
		expect(assignableRoles("OWNER", "OWNER")).toEqual([]);
	});

	it("guestCannotAssign", () => {
		expect(assignableRoles("GUEST", "DEVELOPER")).toEqual([]);
	});

	it("adminCanRemoveDeveloper", () => {
		expect(canRemoveMember("ADMIN", "DEVELOPER")).toBe(true);
	});

	it("adminCannotRemoveAdmin", () => {
		expect(canRemoveMember("ADMIN", "ADMIN")).toBe(false);
	});

	it("ownerCannotBeRemoved", () => {
		expect(canRemoveMember("OWNER", "OWNER")).toBe(false);
	});
});

describe("boards API requests", () => {
	const fetchMock = vi.fn();

	beforeEach(() => {
		fetchMock.mockReset();
		vi.stubGlobal("fetch", fetchMock);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	const json = (body: unknown, status = 200) =>
		new Response(JSON.stringify(body), {
			status,
			headers: { "Content-Type": "application/json" },
		});

	function lastCall() {
		const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
		return { url, options };
	}

	it("prefixesPathsWithApi", async () => {
		fetchMock.mockResolvedValueOnce(json([]));

		await getBoards();

		expect(lastCall().url).toBe("/api/boards");
	});

	it("throwsApiErrorWithServerMessage", async () => {
		fetchMock.mockResolvedValueOnce(json({ message: "Board not found" }, 404));

		const err = await getBoards().catch((e) => e);

		expect(err).toBeInstanceOf(ApiError);
		expect(err.message).toBe("Board not found");
		expect(err.status).toBe(404);
	});

	it("usesGenericMessageWhenErrorBodyIsNotJson", async () => {
		fetchMock.mockResolvedValueOnce(new Response("oops", { status: 500 }));

		const err = await getBoards().catch((e) => e);

		expect(err).toBeInstanceOf(ApiError);
		expect(err.message).toBe("Request failed (500)");
	});

	it("returnsUndefinedFor204", async () => {
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

		await expect(removeMember(1, 2)).resolves.toBeUndefined();
	});

	// Guards the bug where an empty 201 made response.json() throw.
	it("returnsUndefinedForEmpty201", async () => {
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 201 }));

		await expect(inviteMember(1, "a@b.com")).resolves.toBeUndefined();
	});

	it("inviteMemberPostsEmailToInvitationsEndpoint", async () => {
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 201 }));

		await inviteMember(7, "new@test.com");

		const { url, options } = lastCall();
		expect(url).toBe("/api/boards/7/invitations");
		expect(options.method).toBe("POST");
		expect(JSON.parse(options.body as string)).toEqual({ email: "new@test.com" });
	});

	it("inviteMemberSurfaces409AsApiError", async () => {
		fetchMock.mockResolvedValueOnce(json({ message: "Already a member" }, 409));

		const err = await inviteMember(7, "dup@test.com").catch((e) => e);

		expect(err).toBeInstanceOf(ApiError);
		expect(err.status).toBe(409);
	});

	it("inviteMemberSurfaces403WhenNotPermitted", async () => {
		fetchMock.mockResolvedValueOnce(json({ message: "Insufficient permissions" }, 403));

		const err = await inviteMember(7, "x@test.com").catch((e) => e);

		expect(err.status).toBe(403);
		expect(err.message).toBe("Insufficient permissions");
	});

	it("acceptInvitationPostsToAcceptEndpointAndReturnsBoardId", async () => {
		fetchMock.mockResolvedValueOnce(json({ boardId: 42 }));

		const result = await acceptInvitation("abc123");

		const { url, options } = lastCall();
		expect(url).toBe("/api/invitations/abc123/accept");
		expect(options.method).toBe("POST");
		expect(result).toEqual({ boardId: 42 });
	});

	it("acceptInvitationThrows403ForWrongAccount", async () => {
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 403 }));

		const err = await acceptInvitation("abc123").catch((e) => e);

		expect(err).toBeInstanceOf(ApiError);
		expect(err.status).toBe(403);
	});

	it("acceptInvitationThrows404ForInvalidToken", async () => {
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));

		const err = await acceptInvitation("bad").catch((e) => e);

		expect(err.status).toBe(404);
	});
});
