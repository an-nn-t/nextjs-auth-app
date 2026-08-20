import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import type { Role } from "@prisma/client";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes

function getAccessTokenSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return new TextEncoder().encode(secret);
}

function getRefreshTokenSecret(): Uint8Array {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error("JWT_REFRESH_SECRET is not set");
  return new TextEncoder().encode(secret);
}

export interface AccessTokenPayload {
  sub: string;
  role: Role;
  // The backing Session.id, so the client can tell (via /api/auth/me) which
  // entry in its own "active sessions" list is the one it's currently using.
  sid: string;
}

// Short-lived access token. Carries only the minimal claims needed for
// authorization checks (user id + role) — no email or other PII.
export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({ role: payload.role, sid: payload.sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(getAccessTokenSecret());
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAccessTokenSecret());
    return parseAccessTokenPayload(payload);
  } catch {
    return null;
  }
}

function parseAccessTokenPayload(payload: JWTPayload): AccessTokenPayload | null {
  if (typeof payload.sub !== "string") return null;
  if (typeof payload.sid !== "string") return null;
  if (payload.role !== "USER" && payload.role !== "ADMIN") return null;
  return { sub: payload.sub, role: payload.role, sid: payload.sid };
}

export interface RefreshTokenPayload {
  sub: string; // userId
  sid: string; // Session.id, used to look up the DB record for revocation checks
}

// Refresh tokens are signed JWTs (so tampering/forging is impossible without
// JWT_REFRESH_SECRET) but a SHA-256 hash of the issued token is also stored
// in the Session table, so a stolen database dump alone cannot be replayed,
// and any individual session can be revoked server-side before its JWT
// expiry is reached.
export async function signRefreshToken(
  payload: RefreshTokenPayload,
  expiresAt: Date
): Promise<string> {
  return new SignJWT({ sid: payload.sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getRefreshTokenSecret());
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getRefreshTokenSecret());
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") return null;
    return { sub: payload.sub, sid: payload.sid };
  } catch {
    return null;
  }
}
