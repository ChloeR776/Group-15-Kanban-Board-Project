import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import LoginPage from "./LoginPage.tsx";
import { InvalidCredentialsError, login } from "../../api/authentication.ts";

vi.mock("../../api/authentication.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/authentication.ts")>()),
	login: vi.fn(),
}));

function submitLogin(email: string, password: string) {
	fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
	fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
	fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginPage", () => {
	it("callsOnLoginWhenValid", async () => {
		const user = { userId: 2, username: "Admin" };
		vi.mocked(login).mockResolvedValue({ status: "signedIn", user });
		const onLogin = vi.fn();

		render(<LoginPage onLogin={onLogin} onShowSignUp={vi.fn()} />);
		submitLogin("testAdmin@test.com", "Admin");

		await vi.waitFor(() => expect(onLogin).toHaveBeenCalledWith(user));
		expect(login).toHaveBeenCalledWith("testAdmin@test.com", "Admin");
	});

	it("showsErrorOnWrongPassword", async () => {
		vi.mocked(login).mockRejectedValue(new InvalidCredentialsError("Incorrect email or password."));
		const onLogin = vi.fn();

		render(<LoginPage onLogin={onLogin} onShowSignUp={vi.fn()} />);
		submitLogin("testAdmin@test.com", "wrong");

		expect(await screen.findByText("Incorrect email or password.")).toBeInTheDocument();
		expect(screen.getByLabelText("Password")).toHaveValue("");
		expect(onLogin).not.toHaveBeenCalled();
	});

	it("showsErrorWhenServerDown", async () => {
		vi.mocked(login).mockRejectedValue(new TypeError("Failed to fetch"));

		render(<LoginPage onLogin={vi.fn()} onShowSignUp={vi.fn()} />);
		submitLogin("testAdmin@test.com", "Admin");

		expect(await screen.findByText(/Couldn't reach the server/)).toBeInTheDocument();
	});

	it("asksForCodeWhenTwoFactorOn", async () => {
		vi.mocked(login).mockResolvedValue({ status: "twoFactorRequired" });
		const onLogin = vi.fn();

		render(<LoginPage onLogin={onLogin} onShowSignUp={vi.fn()} />);
		submitLogin("testAdmin@test.com", "Admin");

		expect(await screen.findByLabelText("Authentication code")).toBeInTheDocument();
		expect(onLogin).not.toHaveBeenCalled();
	});
});
