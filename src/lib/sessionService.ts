import { createHash, randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { signRefreshToken, verifyRefreshToken } from "@/lib/jwt";
import type { Session, User } from "@prisma/client";

// "Session" here means a refresh-token record, not cookie-based session
// authentication — authentication itself is JWT-only.

export const REMEMBER_ME_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 1 day (acts as a session)

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export interface IssuedSession {
  token: string;
  session: Session;
}

export async function createSession(params: {
  userId: string;
  userAgent: string | null;
  rememberMe: boolean;
}): Promise<IssuedSession> {
  const sessionId = randomUUID();
  const ttl = params.rememberMe ? REMEMBER_ME_TTL_MS : DEFAULT_TTL_MS;
  const expiresAt = new Date(Date.now() + ttl);

  // The token can be signed before the row exists: signing only needs the
  // (client-generated) session id and expiry, not a DB round-trip.
  const token = await signRefreshToken({ sub: params.userId, sid: sessionId }, expiresAt);

  const session = await prisma.session.create({
    data: {
      id: sessionId,
      userId: params.userId,
      refreshTokenHash: hashToken(token),
      userAgent: params.userAgent,
      rememberMe: params.rememberMe,
      expiresAt,
    },
  });

  return { token, session };
}

export interface RotatedSession extends IssuedSession {
  user: User;
}

// Verifies a raw refresh token, and if valid, revokes it and issues a fresh
// one (rotation), so a captured token cannot be replayed indefinitely.
export async function rotateSession(
  rawToken: string,
  userAgent: string | null
): Promise<RotatedSession | null> {
  const payload = await verifyRefreshToken(rawToken);
  if (!payload) return null;

  const existing = await prisma.session.findUnique({ where: { id: payload.sid } });
  if (!existing) return null;
  if (existing.userId !== payload.sub) return null;
  if (existing.revokedAt) return null;
  if (existing.expiresAt.getTime() <= Date.now()) return null;
  if (existing.refreshTokenHash !== hashToken(rawToken)) return null;

  const user = await prisma.user.findUnique({ where: { id: existing.userId } });
  if (!user || user.status !== "ACTIVE") {
    await prisma.session.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });
    return null;
  }

  await prisma.session.update({
    where: { id: existing.id },
    data: { revokedAt: new Date(), lastUsedAt: new Date() },
  });

  const { token, session } = await createSession({
    userId: user.id,
    userAgent,
    rememberMe: existing.rememberMe,
  });

  return { token, session, user };
}

export async function revokeSession(sessionId: string, userId: string): Promise<boolean> {
  const result = await prisma.session.updateMany({
    where: { id: sessionId, userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return result.count > 0;
}

export async function revokeAllSessionsForUser(userId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function listActiveSessions(userId: string): Promise<Session[]> {
  return prisma.session.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastUsedAt: "desc" },
  });
}
