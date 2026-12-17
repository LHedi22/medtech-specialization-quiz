import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./src/lib/security-headers";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    const headers = securityHeaders({
      isDev: process.env.NODE_ENV === "development",
      isPreview: process.env.VERCEL_ENV === "preview",
    });
    return [{ source: "/:path*", headers }];
  },
  transpilePackages: ["@quiz/engine", "@quiz/content", "@quiz/report", "@quiz/db"],
  serverExternalPackages: ["postgres", "@react-pdf/renderer"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
