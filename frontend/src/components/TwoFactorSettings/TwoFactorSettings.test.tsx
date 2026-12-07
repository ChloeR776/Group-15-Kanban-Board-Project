import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import TwoFactorSettings from "./TwoFactorSettings.tsx";
import { disableTwoFactor, enableTwoFactor, startTwoFactorSetup, TwoFactorError } from "../../api/twoFactor.ts";

vi.mock("../../api/twoFactor.ts", async (importOriginal) => ({
	...(await importOriginal<typeof import("../../api/twoFactor.ts")>()),
	startTwoFactorSetup: vi.fn(),
	enableTwoFactor: vi.fn(),
	disableTwoFactor: vi.fn(),
}));

const setup = { secret: "ABCDEFGHIJKLMNOP", qrCode: "data:image/png;base64,AAAA" };

function confirmPassword(password: string) {
	fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
	fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
	fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

async function openSetup() {
	vi.mocked(startTwoFactorSetup).mockResolvedValue(setup);
	confirmPassword("Str0ng!Pass");
	await screen.findByAltText("QR code for setting up your authenticator app");
}

describe("TwoFactorSettings", () => {
	it("setupShowsQrCodeAndKey", async () => {
		render(<TwoFactorSettings enabled={false} onChange={vi.fn()} />);
		await openSetup();

		expect(screen.getByText("ABCD EFGH IJKL MNOP")).toBeInTheDocument();
		expect(startTwoFactorSetup).toHaveBeenCalledWith("Str0ng!Pass");
	});

	it("wrongPasswordStopsSetup", async () => {
		vi.mocked(startTwoFactorSetup).mockRejectedValue(new TwoFactorError("Incorrect password."));

		render(<TwoFactorSettings enabled={false} onChange={vi.fn()} />);
		confirmPassword("Wr0ng!Pass");

		expect(await screen.findByText("Incorrect password.")).toBeInTheDocument();
		expect(screen.queryByAltText("QR code for setting up your authenticator app")).not.toBeInTheDocument();
	});

	it("correctCodeShowsBackupCodes", async () => {
		vi.mocked(enableTwoFactor).mockResolvedValue(["aaaa-bbbb", "cccc-dddd"]);
		const onChange = vi.fn();

		render(<TwoFactorSettings enabled={false} onChange={onChange} />);
		await openSetup();
		fireEvent.change(screen.getByLabelText("Enter the 6-digit code your app shows"), { target: { value: "123456" } });
		fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

		expect(await screen.findByText("aaaa-bbbb")).toBeInTheDocument();
		expect(enableTwoFactor).toHaveBeenCalledWith("123456");
		expect(onChange).toHaveBeenCalledWith(true);
	});

	it("wrongSetupCodeShowsError", async () => {
		vi.mocked(enableTwoFactor).mockRejectedValue(new TwoFactorError("That code isn't right."));
		const onChange = vi.fn();

		render(<TwoFactorSettings enabled={false} onChange={onChange} />);
		await openSetup();
		fireEvent.change(screen.getByLabelText("Enter the 6-digit code your app shows"), { target: { value: "000000" } });
		fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

		expect(await screen.findByText("That code isn't right.")).toBeInTheDocument();
		expect(onChange).not.toHaveBeenCalled();
	});

	it("turnOffNeedsPasswordAndCode", async () => {
		vi.mocked(disableTwoFactor).mockResolvedValue();
		const onChange = vi.fn();

		render(<TwoFactorSettings enabled={true} onChange={onChange} />);
		fireEvent.click(screen.getByRole("button", { name: "Turn off" }));
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Str0ng!Pass" } });
		fireEvent.change(screen.getByLabelText("Authentication or backup code"), { target: { value: "123456" } });
		fireEvent.click(screen.getByRole("button", { name: "Turn off two-step verification" }));

		await vi.waitFor(() => expect(onChange).toHaveBeenCalledWith(false));
		expect(disableTwoFactor).toHaveBeenCalledWith("Str0ng!Pass", "123456");
	});
});
