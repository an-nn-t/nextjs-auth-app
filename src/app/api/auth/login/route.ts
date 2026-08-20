import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/lib/validation";
import { createSession } from "@/lib/sessionService";
import { issueAuthResponse } from "@/lib/authResponse";
import {
  isLockedOut,
  registerFailedLogin,
  resetFailedLogins,
} from "@/lib/rateLimit";

// A fixed, precomputed hash to compare against when the email doesn't exist,
// so the response time for "no such user" matches "wrong password" and
// doesn't leak which case occurred via timing.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync("no-such-account-placeholder", 12);

const GENERIC_INVALID_CREDENTIALS = "メールアドレスまたはパスワードが正しくありません";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "入力内容を確認してください" },
      { status: 400 }
    );
  }
  const { email, password, rememberMe } = parsed.data;

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    return NextResponse.json({ error: GENERIC_INVALID_CREDENTIALS }, { status: 401 });
  }

  if (user.status === "SUSPENDED") {
    return NextResponse.json(
      { error: "このアカウントは停止されています。管理者にお問い合わせください。" },
      { status: 403 }
    );
  }

  if (isLockedOut(user)) {
    const retryAt = user.lockoutUntil as Date;
    return NextResponse.json(
      {
        error: `ログイン試行回数が上限に達しました。${retryAt.toLocaleString(
          "ja-JP"
        )} 以降に再度お試しください。`,
        lockoutUntil: retryAt.toISOString(),
      },
      { status: 429 }
    );
  }

  const passwordValid = await verifyPassword(password, user.passwordHash);
  if (!passwordValid) {
    await registerFailedLogin(user.id);
    return NextResponse.json({ error: GENERIC_INVALID_CREDENTIALS }, { status: 401 });
  }

  await resetFailedLogins(user.id);

  const userAgent = request.headers.get("user-agent");
  const { token, session } = await createSession({
    userId: user.id,
    userAgent,
    rememberMe,
  });

  return issueAuthResponse(user, token, session);
}
