export type Role = "USER" | "ADMIN";
export type UserStatus = "ACTIVE" | "SUSPENDED";

export interface PublicUser {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
}

export interface AuthSuccess {
  accessToken: string;
  accessTokenExpiresIn: number;
  user: PublicUser;
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  rememberMe: boolean;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  role: Role;
  status: UserStatus;
  failedLoginAttempts: number;
  lockoutUntil: string | null;
  createdAt: string;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, (data as { error?: string }).error ?? "エラーが発生しました");
  }
  return data as T;
}

function authHeader(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

export async function apiSignup(email: string, password: string): Promise<{ user: PublicUser }> {
  const res = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return parseJsonOrThrow(res);
}

export async function apiLogin(
  email: string,
  password: string,
  rememberMe: boolean
): Promise<AuthSuccess> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password, rememberMe }),
  });
  return parseJsonOrThrow(res);
}

export async function apiRefresh(): Promise<AuthSuccess> {
  const res = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
  return parseJsonOrThrow(res);
}

export async function apiLogout(): Promise<void> {
  const res = await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  await parseJsonOrThrow(res);
}

export async function apiListSessions(
  token: string
): Promise<{ currentSessionId: string; sessions: SessionInfo[] }> {
  const res = await fetch("/api/auth/sessions", { headers: authHeader(token) });
  return parseJsonOrThrow(res);
}

export async function apiRevokeSession(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/auth/sessions/${id}`, {
    method: "DELETE",
    credentials: "include",
    headers: authHeader(token),
  });
  await parseJsonOrThrow(res);
}

export async function apiDeleteAccount(token: string, password: string): Promise<void> {
  const res = await fetch("/api/auth/account", {
    method: "DELETE",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...authHeader(token) },
    body: JSON.stringify({ password }),
  });
  await parseJsonOrThrow(res);
}

export async function apiAdminListUsers(token: string): Promise<{ users: AdminUser[] }> {
  const res = await fetch("/api/admin/users", { headers: authHeader(token) });
  return parseJsonOrThrow(res);
}

export async function apiAdminSuspend(token: string, id: string): Promise<{ user: PublicUser }> {
  const res = await fetch(`/api/admin/users/${id}/suspend`, {
    method: "POST",
    headers: authHeader(token),
  });
  return parseJsonOrThrow(res);
}

export async function apiAdminUnlock(token: string, id: string): Promise<{ user: PublicUser }> {
  const res = await fetch(`/api/admin/users/${id}/unlock`, {
    method: "POST",
    headers: authHeader(token),
  });
  return parseJsonOrThrow(res);
}
