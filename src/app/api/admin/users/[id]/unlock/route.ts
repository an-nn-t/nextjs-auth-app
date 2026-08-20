import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, unauthorized, forbidden } from "@/lib/auth";

// "Unlock" clears both an admin-issued suspension and a rate-limit-triggered
// automatic lockout — from the operator's point of
// view these are both "this user can't log in", so one action restores
// access regardless of which mechanism caused it.
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser(request);
  if (!auth) return unauthorized();
  if (auth.user.role !== "ADMIN") return forbidden();

  const { id } = await params;

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "ユーザーが見つかりません" }, { status: 404 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { status: "ACTIVE", failedLoginAttempts: 0, lockoutUntil: null },
  });

  return NextResponse.json({
    user: {
      id: updated.id,
      email: updated.email,
      role: updated.role,
      status: updated.status,
    },
  });
}
