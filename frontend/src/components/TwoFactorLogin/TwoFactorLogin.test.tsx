import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import TwoFactorLogin from "./TwoFactorLogin.tsx";
import { LoginCodeError, LoginExpiredError, submitLoginCode } from "../../api/authentication.ts";

vi.mock("../../api/authentication.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/authentication.ts")>()),
	submitLoginCode: vi.fn(),
}));

function submitCode(code: string) {
	fireEvent.change(screen.getByLabelText("Authentication code"), { target: { value: code } });
	fireEvent.click(screen.getByRole("button", { name: "Verify" }));
}

describe("TwoFactorLogin", () => {
	it("correctCodeLogsIn", async () => {
		const user = { userId: 5, username: "new@test.com" };
		vi.mocked(submitLoginCode).mockResolvedValue(user);
		const onLogin = vi.fn();

		render(<TwoFactorLogin onLogin={onLogin} onCancel={vi.fn()} />);
		submitCode(" 123456 ");

		await vi.waitFor(() => expect(onLogin).toHaveBeenCalledWith(user));
		expect(submitLoginCode).toHaveBeenCalledWith("123456");
	});

	it("wrongCodeShowsError", async () => {
		vi.mocked(submitLoginCode).mockRejectedValue(new LoginCodeError("That code isn't right."));

		render(<TwoFactorLogin onLogin={vi.fn()} onCancel={vi.fn()} />);
		submitCode("000000");

		expect(await screen.findByText("That code isn't right.")).toBeInTheDocument();
		expect(screen.getByLabelText("Authentication code")).toHaveValue("");
	});

	it("expiredSignInGoesBack", async () => {
		vi.mocked(submitLoginCode).mockRejectedValue(new LoginExpiredError("Your sign-in has expired."));
		const onCancel = vi.fn();

		render(<TwoFactorLogin onLogin={vi.fn()} onCancel={onCancel} />);
		submitCode("123456");

		await vi.waitFor(() => expect(onCancel).toHaveBeenCalled());
	});

	it("backButtonCancels", () => {
		const onCancel = vi.fn();

		render(<TwoFactorLogin onLogin={vi.fn()} onCancel={onCancel} />);
		fireEvent.click(screen.getByRole("button", { name: "Back to sign in" }));

		expect(onCancel).toHaveBeenCalled();
	});
});
