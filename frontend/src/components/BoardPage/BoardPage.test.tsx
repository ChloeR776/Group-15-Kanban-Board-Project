import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import BoardPage from "./BoardPage.tsx";
import { getBoard } from "../../api/boards.ts";

// Fake the API so tests do not need the backend
vi.mock("../../api/boards.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/boards.ts")>()),
	getBoard: vi.fn(),
}));

// Swap the board columns and the settings window for simple stand-ins,
// because these tests only care whether settings is showing
vi.mock("../KanbanBoard/KanbanBoard.tsx", () => ({
	default: () => <div>Columns</div>,
}));
vi.mock("../BoardSettings/BoardSettings.tsx", () => ({
	default: ({ onClose }: { onClose: () => void }) => (
		<div>
			Settings window
			<button type="button" onClick={onClose}>Close settings</button>
		</div>
	),
}));

// Tests for opening a board with or without its settings
describe("BoardPage settings on load", () => {
	beforeEach(() => {
		vi.mocked(getBoard).mockResolvedValue({
			id: 1,
			name: "Test Board",
			role: "OWNER",
			presentationLink: null,
			demoLink: null,
			reportLink: null,
			documentationLink: null,
		});
	});

	// A board that was just created opens with settings already showing
	it("newBoardOpensWithSettings", async () => {
		render(<BoardPage boardId={1} currentUserId={1} onBack={vi.fn()} openSettingsOnLoad />);

		expect(await screen.findByText("Settings window")).toBeInTheDocument();
	});

	// Closing settings leaves you on the board
	it("closingSettingsStaysOnBoard", async () => {
		render(<BoardPage boardId={1} currentUserId={1} onBack={vi.fn()} openSettingsOnLoad />);

		fireEvent.click(await screen.findByRole("button", { name: "Close settings" }));

		expect(screen.queryByText("Settings window")).not.toBeInTheDocument();
		expect(screen.getByText("Columns")).toBeInTheDocument();
	});

	// Opening an existing board does not open settings by itself
	it("existingBoardOpensWithoutSettings", async () => {
		render(<BoardPage boardId={1} currentUserId={1} onBack={vi.fn()} />);

		expect(await screen.findByText("Columns")).toBeInTheDocument();
		expect(screen.queryByText("Settings window")).not.toBeInTheDocument();
	});
});
