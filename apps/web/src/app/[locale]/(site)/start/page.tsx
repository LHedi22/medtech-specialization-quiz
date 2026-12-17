import { getLocale, getTranslations } from "next-intl/server";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Suspense } from "react";
import { ResumeNotice } from "./resume-notice";
import { StartForm } from "./start-form";

export default async function StartPage() {
  const t = await getTranslations("start");
  const locale = (await getLocale()) as "en" | "fr";
  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-5 py-12 sm:py-20">
      <div className="flex animate-rise flex-col gap-4">
        <Eyebrow>{t("eyebrow")}</Eyebrow>
        <h1 className="text-3xl sm:text-4xl">{t("title")}</h1>
        <p className="leading-relaxed text-muted">{t("lead")}</p>
      </div>
      <Suspense fallback={null}>
        <ResumeNotice />
      </Suspense>
      <StartForm locale={locale} />
    </section>
  );
}
