"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

interface AuthGuardProps {
  children: ReactNode;
  adminOnly?: boolean;
}

// Client-side convenience only: it improves UX by not flashing protected
// content and by redirecting unauthenticated users. The real authorization
// boundary is server-side, in each API route (see src/lib/auth.ts) — every
// API this UI calls independently re-checks the access token and role, so
// hiding a page here never substitutes for that check.
export function AuthGuard({ children, adminOnly = false }: AuthGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return <p className="text-sm text-zinc-500">読み込み中...</p>;
  }

  if (adminOnly && user.role !== "ADMIN") {
    return <p className="text-sm text-red-600">このページにアクセスする権限がありません。</p>;
  }

  return <>{children}</>;
}
