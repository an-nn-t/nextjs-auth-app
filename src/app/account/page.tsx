"use client";

import Link from "next/link";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuth } from "@/contexts/AuthContext";

function AccountDetails() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold tracking-tight">アカウント情報</h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-md border border-zinc-200 p-4 text-sm dark:border-zinc-800">
        <dt className="text-zinc-500">メールアドレス</dt>
        <dd>{user.email}</dd>
        <dt className="text-zinc-500">ロール</dt>
        <dd>{user.role}</dd>
        <dt className="text-zinc-500">ステータス</dt>
        <dd>{user.status}</dd>
        <dt className="text-zinc-500">登録日時</dt>
        <dd>{new Date(user.createdAt).toLocaleString("ja-JP")}</dd>
      </dl>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link
          href="/account/sessions"
          className="rounded-md border border-zinc-300 px-4 py-2 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          アクティブセッションを管理
        </Link>
        {user.role === "ADMIN" && (
          <Link
            href="/admin/users"
            className="rounded-md border border-zinc-300 px-4 py-2 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            管理者ページ
          </Link>
        )}
        <Link
          href="/account/delete"
          className="rounded-md border border-red-300 px-4 py-2 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
        >
          アカウントを削除
        </Link>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <AuthGuard>
      <AccountDetails />
    </AuthGuard>
  );
}
