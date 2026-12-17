import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { StaffGate } from "@/components/staff/staff-gate";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Link } from "@/i18n/navigation";
import { ImportForm } from "./import-form";

export default async function ImportPage() {
  const t = await getTranslations("staff.import");
  const ts = await getTranslations("staff");
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-col gap-3">
        <Eyebrow>{ts("eyebrow")}</Eyebrow>
        <h1 className="text-3xl sm:text-4xl">{t("title")}</h1>
        <p className="leading-relaxed text-muted">{t("lead")}</p>
        <Link href="/staff" className="btn btn-ghost self-start">
          {ts("backHome")}
        </Link>
      </div>
      <Card className="flex flex-col gap-2 text-sm text-ink">
        <p className="font-semibold text-navy">{t("formatTitle")}</p>
        <p>{t("format")}</p>
        <pre className="overflow-x-auto rounded-xs bg-mist p-3 font-mono text-xs">
          {t("example")}
        </pre>
      </Card>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-sm bg-mist" />}>
        <StaffGate action="choices:import">{() => <ImportForm />}</StaffGate>
      </Suspense>
    </section>
  );
}
