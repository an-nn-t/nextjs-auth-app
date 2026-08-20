"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuth } from "@/contexts/AuthContext";
import { apiListSessions, apiRevokeSession, ApiError, type SessionInfo } from "@/lib/api";

function describeDevice(userAgent: string | null): string {
  if (!userAgent) return "不明なデバイス";
  if (/iPhone|iPad/i.test(userAgent)) return `iOS · ${userAgent.slice(0, 60)}`;
  if (/Android/i.test(userAgent)) return `Android · ${userAgent.slice(0, 60)}`;
  if (/Windows/i.test(userAgent)) return `Windows · ${userAgent.slice(0, 60)}`;
  if (/Macintosh/i.test(userAgent)) return `macOS · ${userAgent.slice(0, 60)}`;
  return userAgent.slice(0, 60);
}

function SessionsList() {
  const { accessToken, logout } = useAuth();
  const [sessions, setSessions] = useState<SessionInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!accessToken) return;
    try {
      const data = await apiListSessions(accessToken);
      setSessions(data.sessions);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "セッション情報の取得に失敗しました");
    }
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    let ignore = false;

    apiListSessions(accessToken)
      .then((data) => {
        if (!ignore) setSessions(data.sessions);
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof ApiError ? err.message : "セッション情報の取得に失敗しました");
        }
      });

    return () => {
      ignore = true;
    };
  }, [accessToken]);

  const handleRevoke = async (session: SessionInfo) => {
    if (!accessToken) return;
    setRevokingId(session.id);
    setError(null);
    try {
      await apiRevokeSession(accessToken, session.id);
      if (session.isCurrent) {
        // The cookie backing our own session is now gone — reflect that in
        // the UI immediately rather than showing a stale "logged in" state.
        await logout();
        return;
      }
      await reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ログアウトに失敗しました");
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold tracking-tight">アクティブなセッション</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        現在ログイン中のデバイス・ブラウザの一覧です。心当たりのないセッションは個別にログアウトできます。
      </p>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {!sessions ? (
        <p className="text-sm text-zinc-500">読み込み中...</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {sessions.map((session) => (
            <li
              key={session.id}
              className="flex items-center justify-between rounded-md border border-zinc-200 p-4 text-sm dark:border-zinc-800"
            >
              <div>
                <p className="font-medium">
                  {describeDevice(session.userAgent)}
                  {session.isCurrent && (
                    <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900 dark:text-green-300">
                      現在のセッション
                    </span>
                  )}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  ログイン日時: {new Date(session.createdAt).toLocaleString("ja-JP")}
                </p>
                <p className="text-xs text-zinc-500">
                  最終アクセス: {new Date(session.lastUsedAt).toLocaleString("ja-JP")}
                </p>
                <p className="text-xs text-zinc-500">
                  Remember me: {session.rememberMe ? "有効" : "無効"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRevoke(session)}
                disabled={revokingId === session.id}
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
              >
                {revokingId === session.id ? "処理中..." : "このセッションからログアウト"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SessionsPage() {
  return (
    <AuthGuard>
      <SessionsList />
    </AuthGuard>
  );
}
