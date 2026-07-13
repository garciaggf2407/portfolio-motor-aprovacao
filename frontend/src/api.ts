export type Role = "SOLICITANTE" | "APROVADOR" | "ADMIN";
export type RequestStatus = "ABERTO" | "EM_ANALISE" | "APROVADO" | "REJEITADO" | "CONCLUIDO";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface RequestItem {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  authorId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  authorId: string;
  createdAt: string;
}

export interface RequestDetail extends RequestItem {
  auditLog: AuditLogEntry[];
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3002";

const TOKEN_KEY = "motor_aprovacao_token";
const USER_KEY = "motor_aprovacao_user";

export function saveSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as AuthUser) : null;
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(res.status, body.error ?? `Erro ${res.status}`);
  }

  return body as T;
}

export const api = {
  register: (data: { email: string; password: string; name: string; role: Role }) =>
    request<{ token: string; user: AuthUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  listRequests: (status?: RequestStatus) =>
    request<RequestItem[]>(`/requests${status ? `?status=${status}` : ""}`),

  createRequest: (data: { title: string; description: string }) =>
    request<RequestItem>("/requests", { method: "POST", body: JSON.stringify(data) }),

  getRequest: (id: string) => request<RequestDetail>(`/requests/${id}`),

  approve: (id: string) => request<RequestItem>(`/requests/${id}/approve`, { method: "POST" }),

  reject: (id: string) => request<RequestItem>(`/requests/${id}/reject`, { method: "POST" }),
};

export { ApiError };
