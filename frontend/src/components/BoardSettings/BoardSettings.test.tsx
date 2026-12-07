import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import BoardSettings from "./BoardSettings.tsx";
import { ApiError, deleteBoard, getMembers, renameBoard, type BoardDetails, type BoardMember, type BoardRole } from "../../api/boards.ts";
import { getCurrentUser } from "../../api/authentication.ts";

vi.mock("../../api/boards.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/boards.ts")>()),
	getMembers: vi.fn(),
	deleteBoard: vi.fn(),
	renameBoard: vi.fn(),
}));

// The signed-in user decides whether deleting asks for a 2FA code
vi.mock("../../api/authentication.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/authentication.ts")>()),
	getCurrentUser: vi.fn().mockResolvedValue(null),
}));

const members: BoardMember[] = [
	{ userId: 1, username: "Test", email: "testEmail@test.com", role: "OWNER" },
	{ userId: 2, username: "Admin", email: "testAdmin@test.com", role: "ADMIN" },
	{ userId: 3, username: "Developer", email: "testDeveloper@test.com", role: "DEVELOPER" },
	{ userId: 4, username: "Guest", email: "testUser@test.com", role: "GUEST" },
];

function renderAs(role: BoardRole, currentUserId: number) {
	const board: BoardDetails = {
		id: 1,
		name: "Test Board",
		role,
		presentationLink: null,
		demoLink: null,
		reportLink: null,
		documentationLink: null,
	};

	// Kept so the delete and rename tests can check what happened
	const onLeftBoard = vi.fn();
	const onBoardChanged = vi.fn();
	render(
		<BoardSettings
			board={board}
			currentUserId={currentUserId}
			onClose={vi.fn()}
			onBoardChanged={onBoardChanged}
			onLeftBoard={onLeftBoard}
		/>
	);
	return { onLeftBoard, onBoardChanged };
}

describe("BoardSettings", () => {
	beforeEach(() => {
		vi.mocked(getMembers).mockResolvedValue(members);
	});

	it("listsAllMembers", async () => {
		renderAs("GUEST", 4);

		expect(await screen.findByText("Members (4)")).toBeInTheDocument();
		expect(screen.getByText("testDeveloper@test.com")).toBeInTheDocument();
	});

	it("guestSeesNoControls", async () => {
		renderAs("GUEST", 4);
		await screen.findByText("Members (4)");

		expect(screen.queryByLabelText("Invite by email")).not.toBeInTheDocument();
		expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Leave board" })).toBeInTheDocument();
	});

	it("adminManagesGuestsAndDevelopers", async () => {
		renderAs("ADMIN", 2);
		await screen.findByText("Members (4)");

		expect(screen.getByLabelText("Invite by email")).toBeInTheDocument();
		expect(screen.getByLabelText("Role for Developer")).toBeInTheDocument();
		expect(screen.getByLabelText("Role for Guest")).toBeInTheDocument();
		expect(screen.queryByLabelText("Role for Test")).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "Remove Test" })).not.toBeInTheDocument();
	});

	it("adminCannotOfferAdminRole", async () => {
		renderAs("ADMIN", 2);
		await screen.findByText("Members (4)");

		const roleSelect = screen.getByLabelText("Role for Guest");
		expect(roleSelect).not.toHaveTextContent("Admin");
	});

	it("onlyOwnerSeesTransfer", async () => {
		renderAs("ADMIN", 2);
		await screen.findByText("Members (4)");
		expect(screen.queryByText("Transfer ownership")).not.toBeInTheDocument();
	});

	it("ownerCanTransfer", async () => {
		renderAs("OWNER", 1);
		await screen.findByText("Members (4)");

		expect(screen.getByLabelText("New owner")).toBeInTheDocument();
		expect(screen.getByLabelText("Role for Admin")).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "Leave board" })).not.toBeInTheDocument();
	});
});

// Tests for the Delete board button (Owner only)
describe("BoardSettings delete board", () => {
	beforeEach(() => {
		vi.mocked(getMembers).mockResolvedValue(members);
		vi.mocked(deleteBoard).mockReset();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	// Clicks the Delete board button
	function clickDeleteBoard() {
		fireEvent.click(screen.getByRole("button", { name: "Delete board" }));
	}

	// The Owner sees the button
	it("ownerSeesDeleteBoard", async () => {
		renderAs("OWNER", 1);
		await screen.findByText("Members (4)");

		expect(screen.getByRole("button", { name: "Delete board" })).toBeInTheDocument();
	});

	// Admins do not see it
	it("nonOwnersDoNotSeeDeleteBoard", async () => {
		renderAs("ADMIN", 2);
		await screen.findByText("Members (4)");

		expect(screen.queryByRole("button", { name: "Delete board" })).not.toBeInTheDocument();
	});

	// Pressing Cancel on the confirm keeps the board
	it("cancellingConfirmKeepsBoard", async () => {
		const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
		const { onLeftBoard } = renderAs("OWNER", 1);
		await screen.findByText("Members (4)");

		clickDeleteBoard();

		expect(confirmSpy).toHaveBeenCalledWith("Delete Test Board? This permanently removes all its tasks and members.");
		expect(deleteBoard).not.toHaveBeenCalled();
		expect(onLeftBoard).not.toHaveBeenCalled();
	});

	// Pressing OK deletes the board and goes back to the board list
	it("confirmingDeletesBoardAndLeaves", async () => {
		vi.spyOn(window, "confirm").mockReturnValue(true);
		vi.mocked(deleteBoard).mockResolvedValue(undefined);
		const { onLeftBoard } = renderAs("OWNER", 1);
		await screen.findByText("Members (4)");

		clickDeleteBoard();

		await waitFor(() => expect(onLeftBoard).toHaveBeenCalled());
		expect(deleteBoard).toHaveBeenCalledWith(1, undefined);
	});

	// An Owner with 2FA on types their code, and it is sent with the delete
	it("twoFactorCodeIsSentWithDelete", async () => {
		vi.mocked(getCurrentUser).mockResolvedValueOnce({ userId: 1, username: "Test", twoFactorEnabled: true });
		vi.spyOn(window, "confirm").mockReturnValue(true);
		vi.spyOn(window, "prompt").mockReturnValue("123456");
		vi.mocked(deleteBoard).mockResolvedValue(undefined);
		const { onLeftBoard } = renderAs("OWNER", 1);
		await screen.findByText("Members (4)");

		clickDeleteBoard();

		await waitFor(() => expect(onLeftBoard).toHaveBeenCalled());
		expect(deleteBoard).toHaveBeenCalledWith(1, "123456");
	});

	// A wrong code shows the backend's message and the Owner stays on the board
	it("wrongCodeShowsErrorAndKeepsBoard", async () => {
		vi.mocked(getCurrentUser).mockResolvedValueOnce({ userId: 1, username: "Test", twoFactorEnabled: true });
		vi.spyOn(window, "confirm").mockReturnValue(true);
		vi.spyOn(window, "prompt").mockReturnValue("000000");
		vi.mocked(deleteBoard).mockRejectedValue(new ApiError("That code isn't right. Check your authenticator app and try again.", 400));
		const { onLeftBoard } = renderAs("OWNER", 1);
		await screen.findByText("Members (4)");

		clickDeleteBoard();

		expect(await screen.findByText(/That code isn't right/)).toBeInTheDocument();
		expect(onLeftBoard).not.toHaveBeenCalled();
	});
});

// Tests for renaming a board from Board settings
describe("BoardSettings rename board", () => {
	beforeEach(() => {
		vi.mocked(getMembers).mockResolvedValue(members);
		vi.mocked(renameBoard).mockReset();
	});

	// Guests don't see the name box (Owners do, as the next test uses it)
	it("guestDoesNotSeeRename", async () => {
		renderAs("GUEST", 4);
		await screen.findByText("Members (4)");
		expect(screen.queryByLabelText("Board name")).not.toBeInTheDocument();
	});

	// Saving sends the new name, shows a message and refreshes the board
	it("renamingSavesAndRefreshesBoard", async () => {
		vi.mocked(renameBoard).mockResolvedValue({ id: 1, name: "New Name", role: "OWNER" });
		const { onBoardChanged } = renderAs("OWNER", 1);

		fireEvent.change(await screen.findByLabelText("Board name"), { target: { value: "New Name" } });
		fireEvent.click(screen.getByRole("button", { name: "Rename" }));

		expect(await screen.findByText("The board is now called New Name.")).toBeInTheDocument();
		expect(renameBoard).toHaveBeenCalledWith(1, "New Name");
		expect(onBoardChanged).toHaveBeenCalled();
	});
});
