import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import App from "./App.tsx";
import { getCurrentUser } from "./api/authentication.ts";
import { createBoard, getBoard, getBoards } from "./api/boards.ts";

// Fake the API so tests do not need the backend
vi.mock("./api/authentication.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("./api/authentication.ts")>()),
	getCurrentUser: vi.fn(),
}));
vi.mock("./api/boards.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("./api/boards.ts")>()),
	getBoards: vi.fn(),
	createBoard: vi.fn(),
	getBoard: vi.fn(),
}));

// Simple stand-ins for the columns and settings window
vi.mock("./components/KanbanBoard/KanbanBoard.tsx", () => ({
	default: () => <div>Columns</div>,
}));
vi.mock("./components/BoardSettings/BoardSettings.tsx", () => ({
	default: () => <div>Settings window</div>,
}));

// Tests the whole create flow, from My boards into the new board
describe("App new board flow", () => {
	// Creating a board opens it with settings, then going back and opening it again does not
	it("createThenReopenBoard", async () => {
		vi.mocked(getCurrentUser).mockResolvedValue({ userId: 1, username: "tester" } as Awaited<ReturnType<typeof getCurrentUser>>);
		vi.mocked(getBoards).mockResolvedValue([]);
		vi.mocked(createBoard).mockResolvedValue({ id: 5, name: "New Board", role: "OWNER" });
		vi.mocked(getBoard).mockResolvedValue({
			id: 5,
			name: "New Board",
			role: "OWNER",
			presentationLink: null,
			demoLink: null,
			reportLink: null,
			documentationLink: null,
		});
		render(<App />);

		// Create the board from My boards
		fireEvent.click(await screen.findByRole("button", { name: "+ New board" }));
		fireEvent.change(screen.getByLabelText("Board name"), { target: { value: "New Board" } });
		fireEvent.click(screen.getByRole("button", { name: "Create" }));
		expect(await screen.findByText("Settings window")).toBeInTheDocument();

		// Go back, then open the same board from the list
		vi.mocked(getBoards).mockResolvedValue([{ id: 5, name: "New Board", role: "OWNER" }]);
		fireEvent.click(screen.getByRole("button", { name: /My boards/ }));
		fireEvent.click(await screen.findByText("New Board"));

		expect(await screen.findByText("Columns")).toBeInTheDocument();
		expect(screen.queryByText("Settings window")).not.toBeInTheDocument();
	});
});
