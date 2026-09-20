// Single source of truth for the app's path prefix. next.config.ts's
// basePath and proxy.ts's redirect construction both read this same env
// var, so switching between "served under /lead-gen" (no domain yet) and
// "served at the root of a real subdomain" is one env var change, not a
// code change in two places that could drift out of sync.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
