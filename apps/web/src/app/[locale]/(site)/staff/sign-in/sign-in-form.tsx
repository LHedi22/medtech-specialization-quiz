"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";
import { isAllowedEmail } from "@/lib/email-domain";

type Providers = { microsoft: boolean; google: boolean };

export function SignInForm({
  providers,
  emailHint,
  allowedDomains,
}: {
  providers: Providers;
  emailHint: string;
  allowedDomains?: string;
}) {
  const t = useTranslations("signIn");
  const locale = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const errorFor = (code?: string) =>
    code === "EMAIL_DOMAIN_NOT_ALLOWED"
      ? t("errors.domain")
      : code === "INVALID_OTP" || code === "OTP_EXPIRED" || code === "TOO_MANY_ATTEMPTS"
        ? t("errors.invalidCode")
        : t("errors.generic");

  const social = (provider: "microsoft" | "google") =>
    startTransition(async () => {
      setError(null);
      const res = await authClient.signIn.social({ provider, callbackURL: `/${locale}/staff` });
      if (res.error) setError(errorFor(res.error.code));
    });

  const sendCode = (e: React.FormEvent) => {
    e.preventDefault();
    // The server enforces the domain too; this check gives instant feedback.
    if (!isAllowedEmail(email, allowedDomains)) return setError(t("errors.domain"));
    startTransition(async () => {
      setError(null);
      const res = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
      if (res.error) return setError(errorFor(res.error.code));
      setStep("code");
    });
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      setError(null);
      const res = await authClient.signIn.emailOtp({ email, otp: code });
      if (res.error) return setError(errorFor(res.error.code));
      router.replace("/staff");
      router.refresh();
    });
  };

  const hasSso = providers.microsoft || providers.google;

  return (
    <div className="flex animate-rise flex-col gap-6 [animation-delay:80ms]">
      {hasSso && (
        <div className="flex flex-col gap-3">
          {providers.microsoft && (
            <Button variant="primary" onClick={() => social("microsoft")} disabled={pending}>
              {t("microsoft")}
            </Button>
          )}
          {providers.google && (
            <Button
              variant={providers.microsoft ? "ghost" : "primary"}
              onClick={() => social("google")}
              disabled={pending}
            >
              {t("google")}
            </Button>
          )}
          <p className="flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-current/20 after:h-px after:flex-1 after:bg-current/20">
            {t("or")}
          </p>
        </div>
      )}

      {step === "email" ? (
        <form onSubmit={sendCode} className="flex flex-col gap-4" noValidate>
          <Field
            label={t("emailLabel")}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            hint={emailHint}
            error={error}
          />
          <Button
            type="submit"
            variant={hasSso ? "ghost" : "primary"}
            disabled={pending || !email.includes("@")}
          >
            {t("sendCode")}
          </Button>
        </form>
      ) : (
        <form onSubmit={verify} className="flex flex-col gap-4" noValidate>
          <p className="rounded-xs bg-mist p-4 text-sm text-ink" role="status">
            {t("codeSent", { email })}
          </p>
          <Field
            label={t("codeLabel")}
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            error={error}
            className="text-center text-2xl font-semibold tracking-[0.5em]"
          />
          <Button type="submit" disabled={pending || code.length !== 6}>
            {t("verify")}
          </Button>
          <button
            type="button"
            className="min-h-12 text-sm font-semibold text-teal"
            onClick={() => {
              setStep("email");
              setCode("");
              setError(null);
            }}
          >
            {t("changeEmail")}
          </button>
        </form>
      )}
    </div>
  );
}
