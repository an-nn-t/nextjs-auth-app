import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, unauthorized } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { deleteAccountSchema } from "@/lib/validation";
import { clearRefreshTokenCookie } from "@/lib/cookies";

// Account deletion. Requires re-entering the current
// password as a confirmation step, and is a hard delete: the User row (and
// its Sessions, via onDelete: Cascade) is removed outright rather than
// flagged. See README for why a hard delete was chosen over a soft delete.
export async function DELETE(request: NextRequest) {
  const auth = await requireUser(request);
  if (!auth) return unauthorized();

  const body = await request.json().catch(() => null);
  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "入力内容を確認してください" },
      { status: 400 }
    );
  }

  const passwordValid = await verifyPassword(parsed.data.password, auth.user.passwordHash);
  if (!passwordValid) {
    return NextResponse.json({ error: "パスワードが正しくありません" }, { status: 401 });
  }

  await prisma.user.delete({ where: { id: auth.user.id } });

  const response = NextResponse.json({ message: "アカウントを削除しました" });
  clearRefreshTokenCookie(response);
  return response;
}
