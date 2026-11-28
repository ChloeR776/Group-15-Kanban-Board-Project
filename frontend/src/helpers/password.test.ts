import { describe, expect, it } from "vitest";
import { meetsAllPasswordRules, PASSWORD_RULES } from "./password.ts";

function unmetLabels(password: string) {
	return PASSWORD_RULES.filter((rule) => !rule.isMet(password)).map((rule) => rule.label);
}

describe("password", () => {
	it("strongPasswordMeetsAllRules", () => {
		expect(meetsAllPasswordRules("Str0ng!Pass")).toBe(true);
	});

	it("shortPasswordFails", () => {
		expect(unmetLabels("Ab1!")).toEqual(["At least 8 characters"]);
	});

	it("missingSpecialCharacterFails", () => {
		expect(unmetLabels("Str0ngPass")).toEqual(["A special character"]);
	});
});
