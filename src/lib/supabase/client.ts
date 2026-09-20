import { createBrowserClient } from "@supabase/ssr";

/**
 * Only talks to Supabase Auth (signInWithOtp, verifyOtp, signOut,
 * getSession) — never the app's own data tables. All actual business
 * data still goes through the FastAPI backend (src/lib/api.ts), which
 * verifies the session token itself rather than trusting Supabase's
 * client-side RLS. This keeps the "everything goes through the backend"
 * architecture the rest of the app already relies on, and just adds the
 * login flow on top of it.
 */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
