import { NextRequest, NextResponse } from "next/server";
import { requireUser, unauthorized } from "@/lib/auth";
import { revokeSession } from "@/lib/sessionService";
import { clearRefreshTokenCookie } from "@/lib/cookies";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser(request);
  if (!auth) return unauthorized();

  const { id } = await params;
  const revoked = await revokeSession(id, auth.user.id);
  if (!revoked) {
    return NextResponse.json({ error: "セッションが見つかりません" }, { status: 404 });
  }

  const response = NextResponse.json({ message: "ログアウトしました" });
  if (id === auth.sid) {
    // The caller just revoked the session backing their own refresh cookie.
    clearRefreshTokenCookie(response);
  }
  return response;
}
