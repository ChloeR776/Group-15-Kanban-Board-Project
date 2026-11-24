import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import BoardSettings from "./BoardSettings.tsx";
import { getMembers, type BoardDetails, type BoardMember, type BoardRole } from "../../api/boards.ts";

vi.mock("../../api/boards.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/boards.ts")>()),
	getMembers: vi.fn(),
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

	render(
		<BoardSettings
			board={board}
			currentUserId={currentUserId}
			onClose={vi.fn()}
			onBoardChanged={vi.fn()}
			onLeftBoard={vi.fn()}
		/>
	);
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

		expect(screen.queryByLabelText("Add a member by email")).not.toBeInTheDocument();
		expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /Remove/ })).not.toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Leave board" })).toBeInTheDocument();
	});

	it("adminManagesGuestsAndDevelopers", async () => {
		renderAs("ADMIN", 2);
		await screen.findByText("Members (4)");

		expect(screen.getByLabelText("Add a member by email")).toBeInTheDocument();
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
