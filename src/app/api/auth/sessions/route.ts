import { NextRequest, NextResponse } from "next/server";
import { requireUser, unauthorized } from "@/lib/auth";
import { listActiveSessions } from "@/lib/sessionService";

export async function GET(request: NextRequest) {
  const auth = await requireUser(request);
  if (!auth) return unauthorized();

  const sessions = await listActiveSessions(auth.user.id);

  return NextResponse.json({
    currentSessionId: auth.sid,
    sessions: sessions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      rememberMe: s.rememberMe,
      createdAt: s.createdAt,
      lastUsedAt: s.lastUsedAt,
      expiresAt: s.expiresAt,
      isCurrent: s.id === auth.sid,
    })),
  });
}
