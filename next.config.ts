import type { NextConfig } from "next";

// Nagłówki bezpieczeństwa dla wszystkich tras (TLS kończy Cloudflare/nginx, HSTS bez preload).
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Stary adres prezentacji (link mógł trafić do studentów); query (?uni, ?course) przechodzi dalej.
  async redirects() {
    return [{ source: "/s/e-marketing-automation-cw1", destination: "/s/prezentacja-1", permanent: true }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
