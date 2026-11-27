export type PasswordRule = {
	label: string;
	isMet: (password: string) => boolean;
};

export const PASSWORD_RULES: PasswordRule[] = [
	{ label: "At least 8 characters", isMet: (password) => password.length >= 8 },
	{ label: "An uppercase letter", isMet: (password) => /\p{Lu}/u.test(password) },
	{ label: "A lowercase letter", isMet: (password) => /\p{Ll}/u.test(password) },
	{ label: "A number", isMet: (password) => /\d/.test(password) },
	{ label: "A special character", isMet: (password) => /[^\p{L}\p{N}]/u.test(password) },
];

export function meetsAllPasswordRules(password: string): boolean {
	return PASSWORD_RULES.every((rule) => rule.isMet(password));
}
