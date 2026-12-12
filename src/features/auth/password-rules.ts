/**
 * The host password policy. Clerk enforces only the 8-character minimum on
 * the server (both instances): requiring upper, lower, number and special
 * characters is a paid Clerk feature in production, so these screens are
 * where the other four rules are enforced (decided 2026-12-12). Every form
 * that sets a password must call `passwordProblem` before sending it. Keep
 * MIN_PASSWORD_LENGTH equal to Clerk's minimum.
 */
export const MIN_PASSWORD_LENGTH = 8;

export type PasswordRule = { id: string; label: string; /** Finishes "Your password needs…" */ need: string; test: (password: string) => boolean };

export const PASSWORD_RULES: PasswordRule[] = [
  { id: "length", label: `${MIN_PASSWORD_LENGTH}+ characters`, need: `at least ${MIN_PASSWORD_LENGTH} characters`, test: (p) => p.length >= MIN_PASSWORD_LENGTH },
  { id: "upper", label: "One uppercase", need: "an uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { id: "lower", label: "One lowercase", need: "a lowercase letter", test: (p) => /[a-z]/.test(p) },
  { id: "number", label: "One number", need: "a number", test: (p) => /\d/.test(p) },
  // Anything that isn't a letter, digit or space counts, as it does for Clerk.
  { id: "special", label: "One special character", need: "a special character like $ # @ !", test: (p) => /[^A-Za-z0-9\s]/.test(p) },
];

export type PasswordStrength = { level: 0 | 1 | 2 | 3; label: "" | "Weak" | "Okay" | "Strong" };

/** 1 bar for up to two rules met, 2 for three or four, 3 when all five pass. */
export function passwordStrength(password: string): PasswordStrength {
  if (!password) return { level: 0, label: "" };
  const met = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  if (met === PASSWORD_RULES.length) return { level: 3, label: "Strong" };
  if (met >= 3) return { level: 2, label: "Okay" };
  return { level: 1, label: "Weak" };
}

/** What the password still needs, as one sentence, or null when it passes. */
export function passwordProblem(password: string): string | null {
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.need);
  if (missing.length === 0) return null;
  const list = missing.length === 1 ? missing[0] : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
  return `Your password needs ${list}.`;
}
