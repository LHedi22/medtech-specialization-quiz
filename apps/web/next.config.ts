import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./src/lib/security-headers";
import { sentryIngestOrigin } from "./src/lib/sentry-options";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    const headers = securityHeaders({
      isDev: process.env.NODE_ENV === "development",
      isPreview: process.env.VERCEL_ENV === "preview",
      reportTo: sentryIngestOrigin,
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

// Source maps upload only when SENTRY_AUTH_TOKEN is set; the build never fails on Sentry.
export default withSentryConfig(withNextIntl(nextConfig), {
  silent: true,
  telemetry: false,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
});
