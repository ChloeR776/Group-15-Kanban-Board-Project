import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import PasswordInput from "./PasswordInput.tsx";

function renderPasswordInput() {
	render(
		<>
			<label htmlFor="password">Password</label>
			<PasswordInput id="password" defaultValue="Str0ng!Pass" />
		</>
	);
}

describe("PasswordInput", () => {
	it("hiddenByDefault", () => {
		renderPasswordInput();
		expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
	});

	it("showRevealsPassword", () => {
		renderPasswordInput();
		fireEvent.click(screen.getByRole("button", { name: "Show password" }));
		expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
	});

	it("hideConcealsPasswordAgain", () => {
		renderPasswordInput();
		fireEvent.click(screen.getByRole("button", { name: "Show password" }));
		fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
		expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
	});
});
