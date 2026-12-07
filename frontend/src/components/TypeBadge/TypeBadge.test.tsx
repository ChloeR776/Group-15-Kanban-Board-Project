import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import TypeBadge from "./TypeBadge.tsx";

describe("TypeBadge", () => {
    it("showsRedBugBadgeForBugs", () => {
        render(<TypeBadge type="bug" />);

        const badge = screen.getByRole("img", { name: "Bug" });
        expect(badge).toHaveClass("type-badge-bug");
        expect(badge).not.toHaveClass("type-badge-feature");
    });

    it("showsGreenCogBadgeForFeatures", () => {
        render(<TypeBadge type="feature" />);

        const badge = screen.getByRole("img", { name: "Feature" });
        expect(badge).toHaveClass("type-badge-feature");
        expect(badge).not.toHaveClass("type-badge-bug");
    });

    it("hasATooltip", () => {
        render(<TypeBadge type="bug" />);

        expect(screen.getByTitle("Bug")).toBeInTheDocument();
    });

    it("rendersNothingWhenTypeIsMissing", () => {
        const { container } = render(<TypeBadge type={null} />);

        expect(container).toBeEmptyDOMElement();
    });

    it("rendersNothingForUnknownTypes", () => {
        const { container } = render(<TypeBadge type="chore" />);

        expect(container).toBeEmptyDOMElement();
    });
});