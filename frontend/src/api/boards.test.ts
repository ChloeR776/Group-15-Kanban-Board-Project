import { describe, expect, it } from "vitest";
import { assignableRoles, canRemoveMember, hasRoleAtLeast } from "./boards.ts";

describe("boards", () => {
	it("ranksRolesInOrder", () => {
		expect(hasRoleAtLeast("OWNER", "ADMIN")).toBe(true);
		expect(hasRoleAtLeast("GUEST", "DEVELOPER")).toBe(false);
	});

	it("ownerCanAssignAdmin", () => {
		expect(assignableRoles("OWNER", "GUEST")).toEqual(["GUEST", "DEVELOPER", "ADMIN"]);
	});

	it("adminOnlyAssignsGuestOrDeveloper", () => {
		expect(assignableRoles("ADMIN", "DEVELOPER")).toEqual(["GUEST", "DEVELOPER"]);
	});

	it("adminCannotChangeAdmin", () => {
		expect(assignableRoles("ADMIN", "ADMIN")).toEqual([]);
	});

	it("ownerRoleCannotBeChanged", () => {
		expect(assignableRoles("OWNER", "OWNER")).toEqual([]);
	});

	it("guestCannotAssign", () => {
		expect(assignableRoles("GUEST", "DEVELOPER")).toEqual([]);
	});

	it("adminCanRemoveDeveloper", () => {
		expect(canRemoveMember("ADMIN", "DEVELOPER")).toBe(true);
	});

	it("adminCannotRemoveAdmin", () => {
		expect(canRemoveMember("ADMIN", "ADMIN")).toBe(false);
	});

	it("ownerCannotBeRemoved", () => {
		expect(canRemoveMember("OWNER", "OWNER")).toBe(false);
	});
});
