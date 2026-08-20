// Client-safe: no bcrypt / server-only code, so this can be imported from
// both API routes and browser components (e.g. the signup strength meter).

export const PASSWORD_MIN_LENGTH = 8;

export type PasswordStrengthScore = 0 | 1 | 2 | 3 | 4;

export interface PasswordStrength {
  score: PasswordStrengthScore;
  label: "非常に弱い" | "弱い" | "普通" | "強い" | "非常に強い";
}

const STRENGTH_LABELS: PasswordStrength["label"][] = [
  "非常に弱い",
  "弱い",
  "普通",
  "強い",
  "非常に強い",
];

// Scoring criteria (documented in README):
// +1 length >= 8, +1 length >= 12, +1 upper & lower mixed, +1 digit, +1 symbol
// capped at 4.
export function evaluatePasswordStrength(password: string): PasswordStrength {
  let raw = 0;
  if (password.length >= PASSWORD_MIN_LENGTH) raw++;
  if (password.length >= 12) raw++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) raw++;
  if (/[0-9]/.test(password)) raw++;
  if (/[^a-zA-Z0-9]/.test(password)) raw++;

  const score = Math.min(raw, 4) as PasswordStrengthScore;
  return { score, label: STRENGTH_LABELS[score] };
}

// Server-side minimum policy: reject passwords that are too short or too
// weak, regardless of what the client-side strength meter shows.
export function isPasswordPolicyCompliant(password: string): boolean {
  if (password.length < PASSWORD_MIN_LENGTH) return false;
  const varietyCount = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^a-zA-Z0-9]/.test(password),
  ].filter(Boolean).length;
  return varietyCount >= 2;
}
