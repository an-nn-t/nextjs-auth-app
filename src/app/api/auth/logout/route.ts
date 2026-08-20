import { NextRequest, NextResponse } from "next/server";
import { getRefreshTokenFromRequest, clearRefreshTokenCookie } from "@/lib/cookies";
import { verifyRefreshToken } from "@/lib/jwt";
import { revokeSession } from "@/lib/sessionService";

export async function POST(request: NextRequest) {
  const refreshToken = getRefreshTokenFromRequest(request);

  if (refreshToken) {
    const payload = await verifyRefreshToken(refreshToken);
    if (payload) {
      await revokeSession(payload.sid, payload.sub);
    }
  }

  const response = NextResponse.json({ message: "ログアウトしました" });
  clearRefreshTokenCookie(response);
  return response;
}
