export function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const SESSION_COOKIE = "mcp_session";
export const MFA_COOKIE = "mcp_mfa";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
export const MFA_CHALLENGE_TTL_MS = 1000 * 60 * 5;
