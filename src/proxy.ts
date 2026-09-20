import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Routes that don't require a session — everything else under the app
// (the (app) route group, and the public /audit/[slug] report page,
// which intentionally has its own no-login access already) falls
// through to the auth check below.
const PUBLIC_PATHS = ["/login", "/login/reset"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`)) || pathname.startsWith("/audit/");
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  // getUser() (not getSession()) — this actually revalidates the token
  // against Supabase's Auth server rather than just reading whatever's
  // in the cookie, so an explicitly revoked/signed-out session is
  // caught here rather than only once its exp claim happens to pass.
  // This also transparently refreshes an expiring token and writes the
  // new one back via setAll above — this refresh, run on every request,
  // is what makes "stay logged in" work without the person ever seeing
  // the login page again on a trusted device.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && !isPublicPath(pathname)) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (user && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    // Skip static assets and Next's own internals — everything else
    // (every page, every route) goes through the session check above.
    "/((?!_next/static|_next/image|favicon.ico|icon.png).*)",
  ],
};
