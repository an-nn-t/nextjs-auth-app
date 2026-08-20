import { NextRequest, NextResponse } from "next/server";
import { getRefreshTokenFromRequest, clearRefreshTokenCookie } from "@/lib/cookies";
import { rotateSession } from "@/lib/sessionService";
import { issueAuthResponse } from "@/lib/authResponse";

export async function POST(request: NextRequest) {
  const refreshToken = getRefreshTokenFromRequest(request);
  if (!refreshToken) {
    return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
  }

  const userAgent = request.headers.get("user-agent");
  const rotated = await rotateSession(refreshToken, userAgent);
  if (!rotated) {
    const response = NextResponse.json({ error: "セッションが無効です" }, { status: 401 });
    clearRefreshTokenCookie(response);
    return response;
  }

  return issueAuthResponse(rotated.user, rotated.token, rotated.session);
}
