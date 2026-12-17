"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { type ImportState, importChoices } from "./actions";

export function ImportForm() {
  const t = useTranslations("staff.import");
  const [state, action, pending] = useActionState<ImportState, FormData>(importChoices, {
    status: "idle",
  });
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="file" className="text-sm font-semibold text-navy">
          {t("fileLabel")}
        </label>
        <input
          id="file"
          name="file"
          type="file"
          accept=".csv,text/csv"
          required
          aria-describedby="file-hint"
          className="min-h-12 rounded-xs border border-line bg-white p-2 text-base text-ink file:mr-4 file:min-h-10 file:rounded-xs file:border-0 file:bg-teal-50 file:px-4 file:font-semibold file:text-teal-700"
        />
        <p id="file-hint" className="text-sm text-muted">
          {t("fileHint")}
        </p>
      </div>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? t("importing") : t("submit")}
      </Button>

      <div aria-live="polite">
        {state.status === "error" && (
          <p role="alert" className="font-medium text-danger">
            {t(`errors.${state.reason}`)}
          </p>
        )}
        {state.status === "done" && (
          <div className="flex flex-col gap-3 rounded-sm bg-green-50 p-5">
            <p className="font-semibold text-green">{t("done", { n: state.imported })}</p>
            {state.errors.length > 0 && (
              <>
                <p className="text-sm text-ink">{t("skipped")}</p>
                <ul className="list-disc pl-5 text-sm text-ink">
                  {state.errors.map((e) => (
                    <li key={e.line}>{t(`rowErrors.${e.reason}`, { line: e.line })}</li>
                  ))}
                </ul>
                {state.moreErrors > 0 && (
                  <p className="text-sm text-muted">{t("moreErrors", { n: state.moreErrors })}</p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
