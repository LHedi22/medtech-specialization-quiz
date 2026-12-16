import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { redirect } from "@/i18n/navigation";
import { getSession } from "@/lib/session";
import { getLocale } from "next-intl/server";

async function Welcome() {
  const session = await getSession();
  const locale = await getLocale();
  if (!session) return redirect({ href: "/staff/sign-in", locale });
  const t = await getTranslations("staff");
  const firstName = session.user.name.split(" ")[0] || (session.user.email.split("@")[0] ?? "");
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">{t("greeting", { name: firstName })}</h1>
      <p className="max-w-xl leading-relaxed text-muted">{t("lead")}</p>
      <Card className="mt-4 flex items-center justify-between gap-4">
        <span className="font-semibold text-navy">{t("status")}</span>
        <span className="rounded-xs bg-mist px-3 py-1.5 text-xs font-bold tracking-wider text-navy uppercase">
          {t("comingSoon")}
        </span>
      </Card>
    </>
  );
}

export default async function StaffPage() {
  const t = await getTranslations("staff");
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-5 py-12 sm:px-8 sm:py-20">
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      <Suspense fallback={<div className="h-10 w-2/3 animate-pulse rounded-sm bg-mist" />}>
        <Welcome />
      </Suspense>
    </section>
  );
}
