import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Set only in production. The layout uses it to add the Cloudflare Web Analytics script.
const analytics = Boolean(process.env.CLOUDFLARE_ANALYTICS_TOKEN);

// connect-src also backs the privacy note: the page can only connect to our own server and,
// in production, to the address that receives visit counts.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${
    analytics ? " https://static.cloudflareinsights.com/beacon.min.js" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  `connect-src 'self'${analytics ? " https://cloudflareinsights.com/cdn-cgi/rum" : ""}`,
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
