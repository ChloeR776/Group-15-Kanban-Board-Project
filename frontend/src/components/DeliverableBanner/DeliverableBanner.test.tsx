import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import DeliverableBanner from "./DeliverableBanner.tsx";
import { ApiError, updateDeliverableLinks, type BoardDetails } from "../../api/boards.ts";

vi.mock("../../api/boards.ts", async (importOriginal) => ({
    ...(await importOriginal<typeof import("../../api/boards.ts")>()),
    updateDeliverableLinks: vi.fn(),
}));

function makeBoard(overrides: Partial<BoardDetails> = {}): BoardDetails {
    return {
        id: 1,
        name: "Test Board",
        role: "ADMIN",
        presentationLink: null,
        demoLink: null,
        reportLink: null,
        documentationLink: null,
        ...overrides,
    };
}

function renderBanner(board: BoardDetails, canEdit = true, onSaved = vi.fn()) {
    const utils = render(<DeliverableBanner board={board} canEdit={canEdit} onSaved={onSaved} />);
    return { ...utils, onSaved };
}

describe("DeliverableBanner", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(updateDeliverableLinks).mockResolvedValue(makeBoard());
    });

    // ---------- layout and dots ----------

    it("showsAllFourHeadings", () => {
        renderBanner(makeBoard());

        for (const label of ["Presentation", "Demo", "Report", "Documentation"]) {
            expect(screen.getByLabelText(label)).toBeInTheDocument();
        }
    });

    it("showsEmptyDotsWhenNoLinksAreSaved", () => {
        renderBanner(makeBoard());

        for (const label of ["Presentation", "Demo", "Report", "Documentation"]) {
            const dot = screen.getByRole("img", { name: `No ${label} link yet` });
            expect(dot).not.toHaveClass("deliverable-dot-filled");
        }
    });

    it("fillsTheDotOnlyForSavedLinks", () => {
        renderBanner(makeBoard({ presentationLink: "https://slides.test/deck", reportLink: "https://docs.test/report" }));

        expect(screen.getByRole("img", { name: "Presentation link added" })).toHaveClass("deliverable-dot-filled");
        expect(screen.getByRole("img", { name: "Report link added" })).toHaveClass("deliverable-dot-filled");
        expect(screen.getByRole("img", { name: "No Demo link yet" })).not.toHaveClass("deliverable-dot-filled");
        expect(screen.getByRole("img", { name: "No Documentation link yet" })).not.toHaveClass(
            "deliverable-dot-filled"
        );
    });

    it("prefillsInputsWithSavedLinks", () => {
        renderBanner(makeBoard({ demoLink: "https://demo.test/app" }));

        expect(screen.getByLabelText("Demo")).toHaveValue("https://demo.test/app");
        expect(screen.getByLabelText("Presentation")).toHaveValue("");
    });

    it("dotIgnoresUnsavedTyping", async () => {
        const user = userEvent.setup();
        renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Presentation"), "https://slides.test/deck");

        expect(screen.getByRole("img", { name: "No Presentation link yet" })).not.toHaveClass(
            "deliverable-dot-filled"
        );
    });

    // ---------- read-only view ----------

    it("readOnlyUsersSeeLinksInsteadOfInputs", () => {
        renderBanner(makeBoard({ role: "GUEST", presentationLink: "https://slides.test/deck" }), false);

        const link = screen.getByRole("link", { name: "Open presentation" });
        expect(link).toHaveAttribute("href", "https://slides.test/deck");
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
        expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Save links" })).not.toBeInTheDocument();
    });

    it("readOnlyUsersSeeNotAddedYetForMissingLinks", () => {
        renderBanner(makeBoard({ role: "GUEST", presentationLink: "https://slides.test/deck" }), false);

        expect(screen.getAllByText("Not added yet")).toHaveLength(3);
        expect(screen.queryByRole("link", { name: "Open demo" })).not.toBeInTheDocument();
    });

    it("editorsSeeInputsAndSaveButton", () => {
        renderBanner(makeBoard());

        expect(screen.getAllByRole("textbox")).toHaveLength(4);
        expect(screen.getByRole("button", { name: "Save links" })).toBeInTheDocument();
    });

    // ---------- save button state ----------

    it("saveIsDisabledUntilSomethingChanges", async () => {
        const user = userEvent.setup();
        renderBanner(makeBoard({ demoLink: "https://demo.test/app" }));

        const save = screen.getByRole("button", { name: "Save links" });
        expect(save).toBeDisabled();

        await user.type(screen.getByLabelText("Report"), "https://docs.test/report");
        expect(save).toBeEnabled();
    });

    it("saveDisablesAgainWhenEditIsReverted", async () => {
        const user = userEvent.setup();
        renderBanner(makeBoard({ demoLink: "https://demo.test/app" }));

        const demo = screen.getByLabelText("Demo");
        await user.clear(demo);
        expect(screen.getByRole("button", { name: "Save links" })).toBeEnabled();

        await user.type(demo, "https://demo.test/app");
        expect(screen.getByRole("button", { name: "Save links" })).toBeDisabled();
    });

    // ---------- saving ----------

    it("savingSendsAllFourLinksWithEmptyOnesAsNull", async () => {
        const user = userEvent.setup();
        renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Presentation"), "https://slides.test/deck");
        await user.type(screen.getByLabelText("Documentation"), "http://wiki.test/docs");
        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(updateDeliverableLinks).toHaveBeenCalledWith(1, {
            presentationLink: "https://slides.test/deck",
            demoLink: null,
            reportLink: null,
            documentationLink: "http://wiki.test/docs",
        });
    });

    it("clearingASavedLinkSendsNull", async () => {
        const user = userEvent.setup();
        renderBanner(makeBoard({ demoLink: "https://demo.test/app", reportLink: "https://docs.test/report" }));

        await user.clear(screen.getByLabelText("Demo"));
        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(updateDeliverableLinks).toHaveBeenCalledWith(1, {
            presentationLink: null,
            demoLink: null,
            reportLink: "https://docs.test/report",
            documentationLink: null,
        });
    });

    it("successShowsMessageAndPassesSavedBoardToOnSaved", async () => {
        const updated = makeBoard({ presentationLink: "https://slides.test/deck" });
        vi.mocked(updateDeliverableLinks).mockResolvedValue(updated);
        const user = userEvent.setup();
        const { onSaved } = renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Presentation"), "https://slides.test/deck");
        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(await screen.findByText("Links saved.")).toBeInTheDocument();
        expect(onSaved).toHaveBeenCalledWith(updated);
    });

    it("disablesSaveWhileRequestIsInFlight", async () => {
        let finish!: (board: BoardDetails) => void;
        vi.mocked(updateDeliverableLinks).mockReturnValue(
            new Promise<BoardDetails>((resolve) => (finish = resolve))
        );
        const user = userEvent.setup();
        renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Presentation"), "https://slides.test/deck");
        const save = screen.getByRole("button", { name: "Save links" });
        await user.click(save);

        expect(save).toBeDisabled();

        finish(makeBoard({ presentationLink: "https://slides.test/deck" }));
        expect(await screen.findByText("Links saved.")).toBeInTheDocument();
    });

    // ---------- validation and errors ----------

    it("rejectsLinksThatAreNotHttpOrHttps", async () => {
        const user = userEvent.setup();
        const { onSaved } = renderBanner(makeBoard());

        // A valid URL as far as the browser's type="url" check goes, but not http(s).
        await user.type(screen.getByLabelText("Report"), "ftp://files.test/report");
        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(
            await screen.findByText("Report must be a full link starting with http:// or https://.")
        ).toBeInTheDocument();
        expect(updateDeliverableLinks).not.toHaveBeenCalled();
        expect(onSaved).not.toHaveBeenCalled();
    });

    it("doesNotCallApiForTextThatIsNotAUrl", async () => {
        const user = userEvent.setup();
        renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Demo"), "not a link");
        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(updateDeliverableLinks).not.toHaveBeenCalled();
    });

    it("showsApiErrorMessageWhenSaveFails", async () => {
        vi.mocked(updateDeliverableLinks).mockRejectedValue(new ApiError("Insufficient permissions", 403));
        const user = userEvent.setup();
        const { onSaved } = renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Presentation"), "https://slides.test/deck");
        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(await screen.findByText("Insufficient permissions")).toBeInTheDocument();
        expect(screen.queryByText("Links saved.")).not.toBeInTheDocument();
        expect(onSaved).not.toHaveBeenCalled();
    });

    it("showsGenericMessageForUnexpectedFailure", async () => {
        vi.mocked(updateDeliverableLinks).mockRejectedValue(new Error("boom"));
        const user = userEvent.setup();
        renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Presentation"), "https://slides.test/deck");
        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(await screen.findByText("Couldn't save the links. Please try again.")).toBeInTheDocument();
    });

    it("keepsTheTypedTextAfterAFailedSave", async () => {
        vi.mocked(updateDeliverableLinks).mockRejectedValue(new ApiError("Server down", 500));
        const user = userEvent.setup();
        renderBanner(makeBoard());

        const input = screen.getByLabelText("Presentation");
        await user.type(input, "https://slides.test/deck");
        await user.click(screen.getByRole("button", { name: "Save links" }));
        await screen.findByText("Server down");

        expect(input).toHaveValue("https://slides.test/deck");
    });

    it("clearsOldMessagesOnTheNextSave", async () => {
        vi.mocked(updateDeliverableLinks)
            .mockRejectedValueOnce(new ApiError("Server down", 500))
            .mockResolvedValueOnce(makeBoard({ presentationLink: "https://slides.test/deck" }));
        const user = userEvent.setup();
        renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Presentation"), "https://slides.test/deck");
        await user.click(screen.getByRole("button", { name: "Save links" }));
        await screen.findByText("Server down");

        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(await screen.findByText("Links saved.")).toBeInTheDocument();
        expect(screen.queryByText("Server down")).not.toBeInTheDocument();
    });

    // ---------- props changing ----------

    it("resetsInputsAndDotsWhenTheBoardPropChanges", async () => {
        const user = userEvent.setup();
        const { rerender, onSaved } = renderBanner(makeBoard());

        await user.type(screen.getByLabelText("Presentation"), "https://draft.test/unsaved");

        rerender(
            <DeliverableBanner
                board={makeBoard({ id: 2, presentationLink: "https://slides.test/other", demoLink: "https://demo.test/other" })}
                canEdit
                onSaved={onSaved}
            />
        );

        expect(screen.getByLabelText("Presentation")).toHaveValue("https://slides.test/other");
        expect(screen.getByLabelText("Demo")).toHaveValue("https://demo.test/other");
        expect(screen.getByRole("img", { name: "Demo link added" })).toHaveClass("deliverable-dot-filled");
    });

    it("savesAgainstTheCurrentBoardId", async () => {
        const user = userEvent.setup();
        const { rerender, onSaved } = renderBanner(makeBoard({ id: 1 }));

        rerender(<DeliverableBanner board={makeBoard({ id: 9 })} canEdit onSaved={onSaved} />);
        await user.type(screen.getByLabelText("Demo"), "https://demo.test/app");
        await user.click(screen.getByRole("button", { name: "Save links" }));

        expect(updateDeliverableLinks).toHaveBeenCalledWith(9, expect.any(Object));
    });
});