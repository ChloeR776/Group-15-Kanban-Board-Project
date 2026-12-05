import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { confirmDeleteBoard, deleteBoard } from "./boards.ts";
import { getCurrentUser } from "./authentication.ts";

// Fake the signed-in user so each test can turn 2FA on or off
vi.mock("./authentication.ts", () => ({
	getCurrentUser: vi.fn(),
}));

// Tests for the confirm and 2FA code prompt shared by My boards and Board settings
describe("confirmDeleteBoard", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	// Cancelling the first confirm stops straight away, without asking for a code
	it("cancelStopsBeforeAskingForCode", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(false);
		const promptSpy = vi.spyOn(window, "prompt");

		expect(await confirmDeleteBoard("Test Board")).toBeNull();
		expect(promptSpy).not.toHaveBeenCalled();
	});

	// Without 2FA there is no code to ask for
	it("noCodeWhenTwoFactorIsOff", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(true);
		vi.mocked(getCurrentUser).mockResolvedValue({ userId: 1, username: "tester", twoFactorEnabled: false });
		const promptSpy = vi.spyOn(window, "prompt");

		expect(await confirmDeleteBoard("Test Board")).toEqual({});
		expect(promptSpy).not.toHaveBeenCalled();
	});

	// With 2FA on, the typed code is returned with spaces trimmed
	it("asksForCodeWhenTwoFactorIsOn", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(true);
		vi.mocked(getCurrentUser).mockResolvedValue({ userId: 1, username: "tester", twoFactorEnabled: true });
		vi.spyOn(window, "prompt").mockReturnValue(" 123456 ");

		expect(await confirmDeleteBoard("Test Board")).toEqual({ code: "123456" });
	});

	// Cancelling the code box also cancels the delete
	it("cancellingCodeCancelsDelete", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(true);
		vi.mocked(getCurrentUser).mockResolvedValue({ userId: 1, username: "tester", twoFactorEnabled: true });
		vi.spyOn(window, "prompt").mockReturnValue(null);

		expect(await confirmDeleteBoard("Test Board")).toBeNull();
	});
});

// Tests for what deleteBoard sends to the backend
describe("deleteBoard", () => {
	beforeEach(() => {
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("sendsTheCodeInTheBody", async () => {
		await deleteBoard(4, "123456");

		expect(fetch).toHaveBeenCalledWith("/api/boards/4", expect.objectContaining({
			method: "DELETE",
			body: JSON.stringify({ code: "123456" }),
		}));
	});

	it("sendsNoBodyWithoutACode", async () => {
		await deleteBoard(4);

		expect(vi.mocked(fetch).mock.calls[0][1]?.body).toBeUndefined();
	});
});
