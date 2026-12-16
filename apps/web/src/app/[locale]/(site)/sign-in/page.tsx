import { getTranslations } from "next-intl/server";
import { Eyebrow } from "@/components/ui/eyebrow";
import { env, providers } from "@/lib/env";
import { SignInForm } from "./sign-in-form";

export default async function SignInPage() {
  const t = await getTranslations("signIn");
  const domain = env.ALLOWED_EMAIL_DOMAIN?.split(",")[0]?.trim();
  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-5 py-12 sm:py-20">
      <div className="flex animate-rise flex-col gap-4">
        <Eyebrow>{t("eyebrow")}</Eyebrow>
        <h1 className="text-3xl sm:text-4xl">{t("title")}</h1>
        <p className="leading-relaxed text-muted">{t("lead")}</p>
      </div>
      <SignInForm
        providers={providers}
        allowedDomains={env.ALLOWED_EMAIL_DOMAIN}
        emailHint={domain ? t("emailHint", { domain: `@${domain}` }) : t("emailHintAny")}
      />
    </section>
  );
}
