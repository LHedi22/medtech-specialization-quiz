import { getTranslations } from "next-intl/server";
import { ArrowRight } from "@/components/icons";
import { ButtonLink } from "@/components/ui/button";
import { getParticipant } from "@/lib/participant";

/** Offers to continue when this device already has an unfinished attempt. Reads cookies. */
export async function ResumeNotice() {
  const participant = await getParticipant();
  if (participant?.status !== "in_progress") return null;
  const t = await getTranslations("start.resume");
  return (
    <div className="flex flex-col gap-3 rounded-xs border border-teal bg-mist p-4">
      <p className="text-sm leading-relaxed text-ink">{t("text")}</p>
      <ButtonLink href="/test" className="w-full">
        {t("link")}
        <ArrowRight />
      </ButtonLink>
    </div>
  );
}
