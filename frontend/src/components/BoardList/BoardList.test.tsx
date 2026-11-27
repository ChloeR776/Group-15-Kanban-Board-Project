import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import BoardList from "./BoardList.tsx";
import { ApiError, createBoard, deleteBoard, getBoards, renameBoard } from "../../api/boards.ts";

// Fake the API so tests do not need the backend
vi.mock("../../api/boards.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/boards.ts")>()),
	getBoards: vi.fn(),
	createBoard: vi.fn(),
	deleteBoard: vi.fn(),
	renameBoard: vi.fn(),
}));

// Renders the list, opens the name box and types a board name
async function openFormAndType(name: string) {
	render(<BoardList onOpenBoard={vi.fn()} />);
	await screen.findByText("Test Board");
	fireEvent.click(screen.getByRole("button", { name: "+ New board" }));
	fireEvent.change(screen.getByLabelText("Board name"), { target: { value: name } });
}

// Tests for creating a board from the board list
describe("BoardList create board", () => {
	beforeEach(() => {
		vi.mocked(getBoards).mockResolvedValue([
			{ id: 1, name: "Test Board", role: "OWNER" },
			{ id: 2, name: "Zebra Board", role: "GUEST" },
		]);
		vi.mocked(createBoard).mockReset();
	});

	// Creating adds the board to the list in A to Z order and closes the name box
	it("createdBoardAppearsInAlphabeticalOrder", async () => {
		vi.mocked(createBoard).mockResolvedValue({ id: 3, name: "Middle Board", role: "OWNER" });
		await openFormAndType("Middle Board");

		fireEvent.click(screen.getByRole("button", { name: "Create" }));

		expect(await screen.findByText("Middle Board")).toBeInTheDocument();
		expect(createBoard).toHaveBeenCalledWith("Middle Board");
		expect(screen.getAllByRole("listitem").map((item) => item.textContent))
			.toEqual(["Middle BoardOwner", "Test BoardOwner", "Zebra BoardGuest"]);
		expect(screen.queryByLabelText("Board name")).not.toBeInTheDocument();
	});

	// Escape closes the name box without creating anything
	it("escapeCancelsWithoutCreating", async () => {
		await openFormAndType("Never Made");

		fireEvent.keyDown(screen.getByLabelText("Board name"), { key: "Escape" });

		expect(screen.queryByLabelText("Board name")).not.toBeInTheDocument();
		expect(createBoard).not.toHaveBeenCalled();
	});

	// A blank name is not sent to the backend
	it("blankNameDoesNotCreateBoard", async () => {
		await openFormAndType("   ");

		fireEvent.click(screen.getByRole("button", { name: "Create" }));

		expect(createBoard).not.toHaveBeenCalled();
	});

	// The backend's error message is shown to the user
	it("showsBackendErrorWhenCreateFails", async () => {
		vi.mocked(createBoard).mockRejectedValue(new ApiError("Board name must be 100 characters or fewer.", 400));
		await openFormAndType("a".repeat(101));

		fireEvent.click(screen.getByRole("button", { name: "Create" }));

		expect(await screen.findByRole("alert")).toHaveTextContent("Board name must be 100 characters or fewer.");
	});
});

// Tests for deleting a board from the board list
describe("BoardList delete board", () => {
	beforeEach(() => {
		vi.mocked(getBoards).mockResolvedValue([
			{ id: 1, name: "Test Board", role: "OWNER" },
			{ id: 2, name: "Zebra Board", role: "GUEST" },
		]);
		vi.mocked(deleteBoard).mockReset().mockResolvedValue(undefined);
	});

	// Only boards you own show a Delete button
	it("onlyOwnedBoardsShowDelete", async () => {
		render(<BoardList onOpenBoard={vi.fn()} />);
		await screen.findByText("Test Board");

		expect(screen.getByRole("button", { name: "Delete Test Board" })).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "Delete Zebra Board" })).not.toBeInTheDocument();
	});

	// Confirming deletes the board and removes it from the list; cancelling keeps it
	it("deleteAsksFirstThenRemovesBoard", async () => {
		const confirmSpy = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
		render(<BoardList onOpenBoard={vi.fn()} />);
		const deleteButton = await screen.findByRole("button", { name: "Delete Test Board" });

		fireEvent.click(deleteButton);
		expect(deleteBoard).not.toHaveBeenCalled();

		fireEvent.click(deleteButton);
		await waitFor(() => expect(screen.queryByText("Test Board")).not.toBeInTheDocument());
		expect(deleteBoard).toHaveBeenCalledWith(1);
		confirmSpy.mockRestore();
	});
});

// Tests for renaming a board from the board list
describe("BoardList rename board", () => {
	beforeEach(() => {
		vi.mocked(getBoards).mockResolvedValue([
			{ id: 1, name: "Test Board", role: "OWNER" },
			{ id: 2, name: "Admin Board", role: "ADMIN" },
			{ id: 3, name: "Zebra Board", role: "GUEST" },
		]);
		vi.mocked(renameBoard).mockReset();
	});

	// Owners and Admins get the pencil, Guests don't
	it("onlyOwnersAndAdminsSeeRename", async () => {
		render(<BoardList onOpenBoard={vi.fn()} />);
		await screen.findByText("Test Board");

		expect(screen.getByRole("button", { name: "Rename Test Board" })).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Rename Admin Board" })).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "Rename Zebra Board" })).not.toBeInTheDocument();
	});

	// Saving a new name updates the card and keeps the list in A to Z order
	it("renamedBoardMovesToItsNewPlace", async () => {
		vi.mocked(renameBoard).mockResolvedValue({ id: 1, name: "Apple Board", role: "OWNER" });
		render(<BoardList onOpenBoard={vi.fn()} />);
		fireEvent.click(await screen.findByRole("button", { name: "Rename Test Board" }));

		fireEvent.change(screen.getByLabelText("New name for Test Board"), { target: { value: "Apple Board" } });
		fireEvent.click(screen.getByRole("button", { name: "Save" }));

		expect(await screen.findByText("Apple Board")).toBeInTheDocument();
		expect(renameBoard).toHaveBeenCalledWith(1, "Apple Board");
		expect(screen.getAllByRole("listitem").map((item) => item.textContent))
			.toEqual(["Admin BoardAdmin", "Apple BoardOwner", "Zebra BoardGuest"]);
	});

	// Escape closes the rename box without saving
	it("escapeCancelsRename", async () => {
		render(<BoardList onOpenBoard={vi.fn()} />);
		fireEvent.click(await screen.findByRole("button", { name: "Rename Test Board" }));

		fireEvent.keyDown(screen.getByLabelText("New name for Test Board"), { key: "Escape" });

		expect(screen.getByText("Test Board")).toBeInTheDocument();
		expect(renameBoard).not.toHaveBeenCalled();
	});
});
