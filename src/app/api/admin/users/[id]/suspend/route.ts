import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, unauthorized, forbidden } from "@/lib/auth";
import { revokeAllSessionsForUser } from "@/lib/sessionService";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser(request);
  if (!auth) return unauthorized();
  if (auth.user.role !== "ADMIN") return forbidden();

  const { id } = await params;

  // Guard against an admin accidentally locking themselves out.
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "自分自身のアカウントを停止することはできません" },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "ユーザーが見つかりません" }, { status: 404 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { status: "SUSPENDED" },
  });

  // Suspension takes effect immediately, not after the user's current
  // access token happens to expire.
  await revokeAllSessionsForUser(id);

  return NextResponse.json({
    user: {
      id: updated.id,
      email: updated.email,
      role: updated.role,
      status: updated.status,
    },
  });
}
