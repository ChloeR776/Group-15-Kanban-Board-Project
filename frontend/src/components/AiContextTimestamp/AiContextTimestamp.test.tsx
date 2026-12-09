import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import AiContextTimestamp from "./AiContextTimestamp.tsx";

describe("AiContextTimestamp", () => {
    it("rendersNothingWhenThereIsNoTimestamp", () => {
        const { container } = render(<AiContextTimestamp updatedAt={null} />);
        expect(container).toBeEmptyDOMElement();
    });

    it("rendersNothingWhenUndefined", () => {
        const { container } = render(<AiContextTimestamp updatedAt={undefined} />);
        expect(container).toBeEmptyDOMElement();
    });

    it("rendersNothingForAnUnparseableValue", () => {
        const { container } = render(<AiContextTimestamp updatedAt="garbage" />);
        expect(container).toBeEmptyDOMElement();
    });

    it("showsALabelledTimeElement", () => {
        render(<AiContextTimestamp updatedAt="2026-12-03T14:05:00" />);

        expect(screen.getByText(/AI context updated/)).toBeInTheDocument();
        expect(document.querySelector("time")).toBeInTheDocument();
    });

    it("treatsServerTimesWithoutAZoneAsUtc", () => {
        render(<AiContextTimestamp updatedAt="2026-12-03T14:05:00" />);

        // Same machine-independent instant: 14:05 UTC
        expect(document.querySelector("time")).toHaveAttribute("datetime", "2026-12-03T14:05:00.000Z");
    });

    it("respectsAnExplicitOffset", () => {
        render(<AiContextTimestamp updatedAt="2026-12-03T14:05:00+02:00" />);

        expect(document.querySelector("time")).toHaveAttribute("datetime", "2026-12-03T12:05:00.000Z");
    });
});