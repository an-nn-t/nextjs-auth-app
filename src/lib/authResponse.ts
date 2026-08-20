import { NextResponse } from "next/server";
import type { Session, User } from "@prisma/client";
import { signAccessToken, ACCESS_TOKEN_TTL_SECONDS } from "@/lib/jwt";
import { setRefreshTokenCookie } from "@/lib/cookies";

export function toPublicUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
  };
}

// Shared by /api/auth/login and /api/auth/refresh: both end with "here is a
// fresh access token, and here is the refresh-token cookie backing it".
export async function issueAuthResponse(
  user: User,
  refreshToken: string,
  session: Session
): Promise<NextResponse> {
  const accessToken = await signAccessToken({ sub: user.id, role: user.role, sid: session.id });

  const response = NextResponse.json({
    accessToken,
    accessTokenExpiresIn: ACCESS_TOKEN_TTL_SECONDS,
    user: toPublicUser(user),
  });

  setRefreshTokenCookie(response, refreshToken, session.rememberMe, session.expiresAt);
  return response;
}
