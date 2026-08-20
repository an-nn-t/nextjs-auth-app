import type { NextRequest, NextResponse } from "next/server";

export const REFRESH_TOKEN_COOKIE = "refresh_token";
// Scoped to the auth API surface only — the cookie is never needed by (and
// therefore never sent to) ordinary pages or other API routes.
const REFRESH_COOKIE_PATH = "/api/auth";

export function setRefreshTokenCookie(
  response: NextResponse,
  token: string,
  rememberMe: boolean,
  expiresAt: Date
): void {
  response.cookies.set(REFRESH_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    // "Remember me" unchecked: omit an explicit expiry so the browser treats
    // it as a session cookie (cleared on browser close). The server-side
    // Session.expiresAt (short TTL) is still the authoritative cap either way.
    ...(rememberMe ? { expires: expiresAt } : {}),
  });
}

export function clearRefreshTokenCookie(response: NextResponse): void {
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    maxAge: 0,
  });
}

export function getRefreshTokenFromRequest(request: NextRequest): string | null {
  return request.cookies.get(REFRESH_TOKEN_COOKIE)?.value ?? null;
}
