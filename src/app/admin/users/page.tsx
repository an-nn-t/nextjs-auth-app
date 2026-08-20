"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuth } from "@/contexts/AuthContext";
import {
  apiAdminListUsers,
  apiAdminSuspend,
  apiAdminUnlock,
  ApiError,
  type AdminUser,
} from "@/lib/api";

function computeDisplayStatus(user: AdminUser): { label: string; className: string } {
  if (user.status === "SUSPENDED") {
    return { label: "停止中", className: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300" };
  }
  if (user.lockoutUntil && new Date(user.lockoutUntil).getTime() > Date.now()) {
    return {
      label: "ロック中(レートリミット)",
      className: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300",
    };
  }
  return { label: "有効", className: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" };
}

function UsersTable() {
  const { user: currentUser, accessToken } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const data = await apiAdminListUsers(accessToken);
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ユーザー一覧の取得に失敗しました");
    }
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    let ignore = false;

    apiAdminListUsers(accessToken)
      .then((data) => {
        if (!ignore) setUsers(data.users);
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof ApiError ? err.message : "ユーザー一覧の取得に失敗しました");
        }
      });

    return () => {
      ignore = true;
    };
  }, [accessToken]);

  const handleSuspend = async (id: string) => {
    if (!accessToken) return;
    setProcessingId(id);
    setError(null);
    try {
      await apiAdminSuspend(accessToken, id);
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "操作に失敗しました");
    } finally {
      setProcessingId(null);
    }
  };

  const handleUnlock = async (id: string) => {
    if (!accessToken) return;
    setProcessingId(id);
    setError(null);
    try {
      await apiAdminUnlock(accessToken, id);
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "操作に失敗しました");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold tracking-tight">ユーザー管理</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        全ユーザーの一覧です。アカウントの停止・ロック解除を行えます(管理者専用)。
      </p>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {!users ? (
        <p className="text-sm text-zinc-500">読み込み中...</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-100 text-xs uppercase text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="px-4 py-2">メールアドレス</th>
                <th className="px-4 py-2">ロール</th>
                <th className="px-4 py-2">ステータス</th>
                <th className="px-4 py-2">登録日時</th>
                <th className="px-4 py-2">操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const status = computeDisplayStatus(u);
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="border-t border-zinc-200 dark:border-zinc-800">
                    <td className="px-4 py-2">
                      {u.email}
                      {isSelf && <span className="ml-2 text-xs text-zinc-400">(自分)</span>}
                    </td>
                    <td className="px-4 py-2">{u.role}</td>
                    <td className="px-4 py-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.className}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-500">
                      {new Date(u.createdAt).toLocaleString("ja-JP")}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isSelf || u.status === "SUSPENDED" || processingId === u.id}
                          onClick={() => handleSuspend(u.id)}
                          className="rounded-md border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          停止
                        </button>
                        <button
                          type="button"
                          disabled={status.label === "有効" || processingId === u.id}
                          onClick={() => handleUnlock(u.id)}
                          className="rounded-md border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        >
                          ロック解除
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <AuthGuard adminOnly>
      <UsersTable />
    </AuthGuard>
  );
}
