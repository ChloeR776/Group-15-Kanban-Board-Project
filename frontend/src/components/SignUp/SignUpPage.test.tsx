import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import SignUpPage from "./SignUpPage.tsx";
import { SignUpError, signUp } from "../../api/authentication.ts";

vi.mock("../../api/authentication.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/authentication.ts")>()),
	signUp: vi.fn(),
}));

function submitSignUp(email: string, password: string, confirmPassword: string) {
	fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
	fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
	fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: confirmPassword } });
	fireEvent.click(screen.getByRole("button", { name: "Create account" }));
}

describe("SignUpPage", () => {
	it("callsOnSignUpWhenValid", async () => {
		const user = { userId: 5, username: "new@test.com", email: "new@test.com", emailVerified: false };
		vi.mocked(signUp).mockResolvedValue(user);
		const onSignUp = vi.fn();

		render(<SignUpPage onSignUp={onSignUp} onShowLogin={vi.fn()} />);
		submitSignUp("new@test.com", "Str0ng!Pass", "Str0ng!Pass");

		await vi.waitFor(() => expect(onSignUp).toHaveBeenCalledWith(user));
		expect(signUp).toHaveBeenCalledWith("new@test.com", "Str0ng!Pass", "Str0ng!Pass");
	});

	it("blocksWeakPassword", () => {
		vi.mocked(signUp).mockClear();
		render(<SignUpPage onSignUp={vi.fn()} onShowLogin={vi.fn()} />);
		submitSignUp("new@test.com", "password", "password");

		expect(screen.getByRole("alert")).toHaveTextContent("doesn't meet all the requirements");
		expect(signUp).not.toHaveBeenCalled();
	});

	it("blocksMismatchedPasswords", () => {
		vi.mocked(signUp).mockClear();
		render(<SignUpPage onSignUp={vi.fn()} onShowLogin={vi.fn()} />);
		submitSignUp("new@test.com", "Str0ng!Pass", "Different1!");

		expect(screen.getByRole("alert")).toHaveTextContent("Passwords don't match.");
		expect(signUp).not.toHaveBeenCalled();
	});

	it("showsTakenEmailError", async () => {
		vi.mocked(signUp).mockRejectedValue(new SignUpError("An account already uses that email address."));

		render(<SignUpPage onSignUp={vi.fn()} onShowLogin={vi.fn()} />);
		submitSignUp("testAdmin@test.com", "Str0ng!Pass", "Str0ng!Pass");

		expect(await screen.findByText("An account already uses that email address.")).toBeInTheDocument();
	});

	it("ticksRulesAsYouType", () => {
		render(<SignUpPage onSignUp={vi.fn()} onShowLogin={vi.fn()} />);
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "abcdefgh" } });

		expect(screen.getByText("At least 8 characters").closest("li")).toHaveClass("met");
		expect(screen.getByText("An uppercase letter").closest("li")).not.toHaveClass("met");
	});
});
