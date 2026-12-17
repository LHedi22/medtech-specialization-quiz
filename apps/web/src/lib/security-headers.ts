/**
 * Security headers for every response. Kept in one pure function so tests can check them.
 *
 * Why no nonce: with `cacheComponents`, pages ship a prerendered static shell whose inline
 * bootstrap scripts are written at build time, so a per-request nonce can never be on them.
 * Nonces would force every page to render per request and drop the static shells that keep
 * the test fast. Instead scripts are limited to this origin plus Next's inline bootstrap,
 * and everything else (objects, frames, form targets, base URI, outside connections) is locked.
 */
export function securityHeaders({
  isDev = false,
  isPreview = false,
  reportTo,
}: { isDev?: boolean; isPreview?: boolean; reportTo?: string } = {}) {
  // Vercel's comment toolbar on preview deployments loads from vercel.live.
  const live = isPreview ? " https://vercel.live" : "";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${live}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${live}`,
    "font-src 'self' data:",
    `connect-src 'self'${reportTo ? ` ${reportTo}` : ""}${live}${isPreview ? " wss://ws-us3.pusher.com" : ""}`,
    `frame-src ${isPreview ? "https://vercel.live" : "'none'"}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
  ];
}
