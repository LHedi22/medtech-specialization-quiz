import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Logo({ tone = "color" }: { tone?: "color" | "white" }) {
  const t = await getTranslations("common");
  return (
    <Link href="/" className="inline-flex shrink-0 items-center" aria-label={t("logoAlt")}>
      <Image
        src={tone === "white" ? "/brand/medtech-logo-white.png" : "/brand/medtech-logo.png"}
        alt={t("logoAlt")}
        width={220}
        height={89}
        priority
        className="h-11 w-auto sm:h-12"
      />
    </Link>
  );
}
