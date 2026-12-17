import type { Program } from "@quiz/engine";
import { getLocale, getTranslations } from "next-intl/server";
import { ProgramBadge, programBg } from "@/components/ui/program-badge";
import { percent } from "@/lib/percent";

const EXAMPLE: { program: Program; share: number }[] = [
  { program: "SE", share: 52 },
  { program: "CSE", share: 31 },
  { program: "RE", share: 17 },
];

/** An illustrative result card: shows the product's promise without stock imagery. */
export async function ResultPreview() {
  const t = await getTranslations();
  const locale = await getLocale();
  return (
    <figure className="relative mx-auto w-full max-w-md lg:mx-0">
      {/* Organic shape echoing the hero blob on smu.tn */}
      <svg
        aria-hidden
        viewBox="0 0 200 200"
        className="absolute -top-10 -right-8 h-44 w-44 text-orange opacity-90 sm:-right-12 sm:h-56 sm:w-56"
      >
        <path
          fill="currentColor"
          d="M43.6,-60.5C55.7,-51.3,64,-37.3,69.2,-21.9C74.4,-6.5,76.6,10.3,71.1,24.3C65.6,38.3,52.5,49.5,38.1,58.3C23.7,67.1,7.9,73.5,-8.6,74.6C-25.1,75.7,-42.3,71.5,-53.8,60.8C-65.3,50.1,-71.1,32.9,-72.9,15.9C-74.7,-1.1,-72.5,-17.9,-64.3,-31C-56.1,-44.1,-41.9,-53.5,-27.7,-61.9C-13.5,-70.3,0.7,-77.7,15.1,-76.3C29.5,-74.9,31.5,-69.7,43.6,-60.5Z"
          transform="translate(100 100)"
        />
      </svg>
      <div className="relative rounded-sm border border-line bg-white p-5 shadow-[0_24px_48px_-24px_rgba(32,53,73,0.35)] sm:p-7">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow text-muted">{t("landing.preview.label")}</p>
          <span className="text-xs text-muted">{t("landing.preview.note")}</span>
        </div>
        <ul className="mt-6 flex flex-col gap-5">
          {EXAMPLE.map(({ program, share }, i) => (
            <li key={program} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-3">
                  <ProgramBadge program={program} />
                  <span className="text-sm font-semibold text-navy">
                    {t(`common.programs.${program}`)}
                  </span>
                </span>
                <span className="text-lg font-bold text-navy tabular-nums">
                  {percent(share, locale)}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-mist">
                <div
                  className={`${programBg[program]} h-full origin-left animate-grow rounded-full`}
                  style={{ width: `${share}%`, animationDelay: `${200 + i * 120}ms` }}
                />
              </div>
            </li>
          ))}
        </ul>
        <figcaption className="mt-6 border-t border-line pt-4 text-sm text-muted">
          {t("landing.preview.caption")}
        </figcaption>
      </div>
    </figure>
  );
}
