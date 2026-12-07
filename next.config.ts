import type { NextConfig } from "next";

// Browser security headers on every response (SEC-06, PROJ-1 BUG-6). Block from
// docs/stacks/framework-nextjs.md → "Security headers". The CSP only sets frame-ancestors: a full
// script/style policy needs the report-only rollout from docs/production/security-headers.md.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
