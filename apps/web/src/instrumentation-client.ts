import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry-options";

Sentry.init({ ...sentryOptions, integrations: [] });

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
