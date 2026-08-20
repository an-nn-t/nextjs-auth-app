"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/AuthGuard";
import { PasswordInput } from "@/components/PasswordInput";
import { useAuth } from "@/contexts/AuthContext";
import { apiDeleteAccount, ApiError } from "@/lib/api";

function DeleteAccountForm() {
  const router = useRouter();
  const { accessToken, logout } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDelete = async (e: FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await apiDeleteAccount(accessToken, password);
      await logout();
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "削除に失敗しました");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-4 text-xl font-semibold tracking-tight text-red-600">アカウントの削除</h1>
      <p className="mb-6 text-sm text-zinc-600 dark:text-zinc-400">
        アカウントを削除すると、登録情報とすべてのログインセッションが完全に削除され、元に戻すことはできません。
      </p>

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
        >
          アカウントを削除する
        </button>
      ) : (
        <form onSubmit={handleDelete} className="flex flex-col gap-4">
          <div>
            <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium">
              確認のため、現在のパスワードを入力してください
            </label>
            <PasswordInput
              id="confirmPassword"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              required
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
            >
              {isSubmitting ? "削除中..." : "本当に削除する"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
            >
              キャンセル
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function DeleteAccountPage() {
  return (
    <AuthGuard>
      <DeleteAccountForm />
    </AuthGuard>
  );
}
