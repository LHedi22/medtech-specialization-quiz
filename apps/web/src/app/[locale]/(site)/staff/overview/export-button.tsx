"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { createOverviewExport, type ExportState } from "./actions";

/** Creates a one-hour link, then offers it as a download the dean can also forward. */
export function ExportButton({ locale }: { locale: "en" | "fr" }) {
  const t = useTranslations("staff.overview");
  const [state, action, pending] = useActionState<ExportState, FormData>(createOverviewExport, {});
  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <input type="hidden" name="locale" value={locale} />
      {state.url ? (
        <a href={state.url} download className="btn btn-primary self-start">
          {t("download")}
        </a>
      ) : (
        <Button type="submit" variant="ghost" disabled={pending} className="self-start">
          {t("export")}
        </Button>
      )}
      <p aria-live="polite" className="text-sm text-muted">
        {state.url ? t("linkReady") : state.error ? t("exportForbidden") : ""}
      </p>
    </form>
  );
}
