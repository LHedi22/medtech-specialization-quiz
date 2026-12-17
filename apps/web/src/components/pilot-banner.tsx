import { getTranslations } from "next-intl/server";

/**
 * Tells students the questionnaire is still being piloted. On unless PILOT_BANNER=off.
 * The value is read when the page shell is built, so changing it needs a redeploy.
 */
export async function PilotBanner() {
  if (process.env.PILOT_BANNER === "off") return null;
  const t = await getTranslations("pilot");
  return (
    <aside aria-label={t("label")} className="bg-navy-900 text-white">
      <p className="mx-auto w-full max-w-6xl px-5 py-2.5 text-sm leading-snug sm:px-8">
        <span className="mr-2 inline-block rounded-xs bg-yellow px-1.5 py-0.5 text-xs font-bold tracking-wide text-navy-900 uppercase">
          {t("tag")}
        </span>
        {t("text")}
      </p>
    </aside>
  );
}
