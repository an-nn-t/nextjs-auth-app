"use client";

import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";

export default function Home() {
  const { user, isLoading } = useAuth();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        認証・認可機能を備えたWebアプリ
      </h1>
      <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        Next.js + Prisma + JWT(アクセストークン / リフレッシュトークン)によるトークンベース認証のデモです。
        管理者機能・アカウント削除・アクティブセッション管理・ログイン試行のレートリミットなどを実装しています。
      </p>

      {!isLoading && !user && (
        <div className="flex gap-3">
          <Link
            href="/signup"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
          >
            新規登録
          </Link>
          <Link
            href="/login"
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            ログイン
          </Link>
        </div>
      )}

      {!isLoading && user && (
        <div className="rounded-md border border-zinc-200 p-4 text-sm dark:border-zinc-800">
          <p>
            <span className="font-medium">{user.email}</span> としてログイン中です(ロール: {user.role})。
          </p>
          <div className="mt-3 flex gap-3">
            <Link href="/account" className="text-zinc-700 underline dark:text-zinc-300">
              アカウント情報
            </Link>
            <Link href="/account/sessions" className="text-zinc-700 underline dark:text-zinc-300">
              アクティブセッション
            </Link>
            {user.role === "ADMIN" && (
              <Link href="/admin/users" className="text-zinc-700 underline dark:text-zinc-300">
                管理者ページ
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
