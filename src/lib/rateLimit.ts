import { prisma } from "@/lib/prisma";

// Server-side login rate limiting, keyed per account rather
// than per IP: it's enough to stop credential-stuffing against one account
// and avoids needing to trust a reverse-proxy-supplied client IP.
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export function isLockedOut(user: { lockoutUntil: Date | null }): boolean {
  return !!user.lockoutUntil && user.lockoutUntil.getTime() > Date.now();
}

export async function registerFailedLogin(userId: string): Promise<{ lockoutUntil: Date | null }> {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: { increment: 1 } },
  });

  if (updated.failedLoginAttempts < MAX_FAILED_LOGIN_ATTEMPTS) {
    return { lockoutUntil: null };
  }

  const lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
  await prisma.user.update({
    where: { id: userId },
    data: { lockoutUntil },
  });
  return { lockoutUntil };
}

export async function resetFailedLogins(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { failedLoginAttempts: 0, lockoutUntil: null },
  });
}
