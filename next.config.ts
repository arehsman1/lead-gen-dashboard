import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Serves the app under a path prefix (e.g. /lead-gen) instead of the
  // root, so it can run on a bare IP:port without a domain or nginx.
  // Controlled by NEXT_PUBLIC_BASE_PATH so switching to a real subdomain
  // later (no prefix needed) is just an env var change, not a code
  // change. IMPORTANT: this is read at build time — set it in .env.local
  // before `npm run build`, changing it later needs a rebuild, not just
  // a restart. See deploy/DEPLOYMENT.md.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
};

export default nextConfig;
