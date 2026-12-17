import { getTranslations } from "next-intl/server";
import { rateReport, revokeShare, shareReport } from "@/app/[locale]/(site)/report/share-actions";
import { cn } from "@/lib/cn";
import { getFeedback, listAdvisors, listGrants } from "@/lib/sharing";

/** "Share with an advisor" and "Was this helpful?" blocks. Plain forms: they work without JS. */
export async function ShareAndFeedback({
  attemptId,
  locale,
}: {
  attemptId: string;
  locale: string;
}) {
  const t = await getTranslations("report");
  const [advisors, grants, helpful] = await Promise.all([
    listAdvisors(),
    listGrants(attemptId),
    getFeedback(attemptId),
  ]);

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <section
        id="share"
        aria-labelledby="share-title"
        className="flex min-w-0 scroll-mt-24 flex-col gap-4 rounded-sm border border-line bg-white p-5 sm:p-7"
      >
        <h2 id="share-title" className="text-xl">
          {t("share.title")}
        </h2>
        <p className="text-sm leading-relaxed text-muted">{t("share.intro")}</p>
        {advisors.length === 0 ? (
          <p className="text-sm text-ink">{t("share.none")}</p>
        ) : (
          <form action={shareReport} className="flex flex-col gap-4">
            <input type="hidden" name="locale" value={locale} />
            <div className="flex flex-col gap-2">
              <label htmlFor="advisorId" className="text-sm font-semibold text-navy">
                {t("share.advisor")}
              </label>
              <select
                id="advisorId"
                name="advisorId"
                required
                defaultValue=""
                className="min-h-12 rounded-xs border border-line bg-white px-4 text-base text-ink focus:border-teal"
              >
                <option value="" disabled>
                  {t("share.pick")}
                </option>
                {advisors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-semibold text-navy">{t("share.scope")}</legend>
              {(["scores", "full"] as const).map((scope) => (
                <label
                  key={scope}
                  className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xs border border-line px-4 py-3 has-[:checked]:border-teal has-[:checked]:bg-teal-50"
                >
                  <input
                    type="radio"
                    name="scope"
                    value={scope}
                    defaultChecked={scope === "scores"}
                    className="mt-1 size-4 accent-teal"
                  />
                  <span className="flex flex-col">
                    <span className="font-semibold text-navy">{t(`share.${scope}`)}</span>
                    <span className="text-sm text-muted">{t(`share.${scope}Hint`)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <button type="submit" className="btn btn-primary self-start">
              {t("share.submit")}
            </button>
          </form>
        )}
        {grants.length > 0 && (
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <p className="text-sm font-semibold text-navy">{t("share.sharedWith")}</p>
            <ul className="flex flex-col gap-2">
              {grants.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-ink">
                    {g.advisorName}{" "}
                    <span className="text-sm text-muted">· {t(`share.${g.scope}`)}</span>
                  </span>
                  <form action={revokeShare}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="grantId" value={g.id} />
                    <button type="submit" className="btn btn-ghost">
                      {t("share.revoke")}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section
        id="feedback"
        aria-labelledby="feedback-title"
        className="flex min-w-0 scroll-mt-24 flex-col gap-4 rounded-sm border border-line bg-white p-5 sm:p-7"
      >
        <h2 id="feedback-title" className="text-xl">
          {t("feedback.title")}
        </h2>
        <form action={rateReport} className="flex flex-col gap-3">
          <input type="hidden" name="locale" value={locale} />
          <div
            role="group"
            aria-labelledby="feedback-title"
            className="grid max-w-80 grid-cols-5 gap-2"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="submit"
                name="helpful"
                value={n}
                aria-pressed={helpful === n}
                aria-label={t("feedback.rate", { n })}
                className={cn(
                  "flex h-12 min-w-0 items-center justify-center rounded-xs border text-lg font-bold transition-colors",
                  helpful === n
                    ? "border-teal bg-teal text-white"
                    : "border-line bg-white text-navy hover:border-teal",
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="flex justify-between text-xs text-muted" aria-hidden>
            <span>{t("feedback.low")}</span>
            <span>{t("feedback.high")}</span>
          </p>
        </form>
        {helpful !== null && (
          <p role="status" className="text-sm font-medium text-green">
            {t("feedback.thanks")}
          </p>
        )}
      </section>
    </div>
  );
}
