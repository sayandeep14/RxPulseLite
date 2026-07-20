const USERNAME_CHANGE_COOLDOWN_DAYS = 182; // ~6 months

export function generateUsername(name: string): string {
  const base =
    name
      .replace(/^dr\.?\s*/i, "")
      .trim()
      .split(/\s+/)[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "doctor";
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base}${suffix}`;
}

export function isValidUsernameFormat(username: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(username);
}

export function usernameCooldownRemainingDays(usernameChangedAt: string | null): number {
  if (!usernameChangedAt) return 0;
  const changedAt = new Date(usernameChangedAt).getTime();
  const cooldownEnds = changedAt + USERNAME_CHANGE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  const remainingMs = cooldownEnds - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / (24 * 60 * 60 * 1000)) : 0;
}
