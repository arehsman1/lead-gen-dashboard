import { createSupabaseServerClient } from "@/lib/supabase/server";
import { API_URL, ApiError, handleResponse } from "@/lib/api";

/** Use inside server components only — never import this from a "use
 * client" file. Same as apiFetch, but reads the session from Next.js's
 * server-side cookie store (via createSupabaseServerClient, which pulls
 * in next/headers) instead of the browser client, and opts out of
 * Next.js's fetch cache since this data changes on every request.
 *
 * Kept in its own module from apiFetch (src/lib/api.ts) specifically so
 * next/headers never ends up reachable from a client bundle — Turbopack
 * still traces a same-file dynamic import's target into the client
 * graph, so file-level separation is what actually works, not just a
 * conditional import. */
export async function apiFetchServer<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const supabase = await createSupabaseServerClient();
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
    cache: "no-store",
  });
  return handleResponse<T>(res);
}

export { ApiError };
