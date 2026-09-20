import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * For use in server components and server actions — reads/writes the
 * session via Next.js's cookies() so a refreshed token gets written back
 * for the next request. Middleware (src/middleware.ts) is what actually
 * performs the refresh on most requests; this is mainly for reading the
 * current session to decide what to render, and as the second,
 * independent auth check server components run in their own data path
 * (see (app)/layout.tsx) rather than trusting middleware alone.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component that can't set cookies (no
          // response object available there) — safe to ignore, since
          // middleware handles the actual refresh write-back for every
          // real request; this only matters for direct server-render
          // reads, which don't need to persist a refreshed token
          // themselves.
        }
      },
    },
  });
}
