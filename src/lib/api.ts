import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail ?? detail;
    } catch {
      // response wasn't JSON — fall back to statusText
    }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

/** Use inside client components ("use client"). Attaches the current
 * Supabase session's access token as a Bearer header — the backend
 * verifies it itself (app.core.auth) rather than trusting anything the
 * client claims. If there's no session (shouldn't normally happen,
 * since middleware and (app)/layout.tsx both already redirect
 * unauthenticated requests to /login before this would run), the
 * request goes out without an Authorization header and the backend
 * correctly 401s it.
 *
 * Deliberately kept in its own file from apiFetchServer
 * (src/lib/api-server.ts) — that one imports next/headers indirectly
 * via the server Supabase client, which bundlers will pull into the
 * client build if it's importable from the same module a Client
 * Component also imports, even behind a dynamic import. Two files, two
 * environments. */
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
      ...options.headers,
    },
  });
  return handleResponse<T>(res);
}

export { ApiError, handleResponse, API_URL };
