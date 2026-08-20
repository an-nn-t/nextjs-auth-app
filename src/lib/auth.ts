import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { verifyAccessToken, type AccessTokenPayload } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";

export async function getAccessTokenPayload(
  request: NextRequest
): Promise<AccessTokenPayload | null> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  if (!token) return null;
  return verifyAccessToken(token);
}

export function unauthorized(message = "認証が必要です"): NextResponse {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbidden(message = "権限がありません"): NextResponse {
  return NextResponse.json({ error: message }, { status: 403 });
}

export interface AuthenticatedUser {
  user: NonNullable<Awaited<ReturnType<typeof prisma.user.findUnique>>>;
  sid: string;
}

// Verifies the access token AND re-checks the user's current status/role in
// the DB, so a suspended user's still-valid (not yet expired) access token
// is rejected immediately rather than waiting up to 15 minutes for expiry.
export async function requireUser(request: NextRequest): Promise<AuthenticatedUser | null> {
  const payload = await getAccessTokenPayload(request);
  if (!payload) return null;

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || user.status !== "ACTIVE") return null;

  return { user, sid: payload.sid };
}
