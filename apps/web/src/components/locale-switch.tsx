"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/cn";

// Each language is named in itself, so a screen reader announces it correctly.
const LANGUAGE_NAMES: Record<string, string> = { en: "English", fr: "Français" };

export function LocaleSwitch() {
  const t = useTranslations("common");
  const active = useLocale();
  const pathname = usePathname();
  return (
    <nav aria-label={t("language")} className="flex rounded-xs border border-line p-0.5">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          hrefLang={locale}
          lang={locale}
          aria-label={LANGUAGE_NAMES[locale]}
          aria-current={locale === active ? "true" : undefined}
          className={cn(
            "flex h-12 min-w-12 items-center justify-center rounded-xs px-2 text-xs font-bold tracking-widest uppercase transition-colors",
            locale === active ? "bg-navy text-white" : "text-navy hover:bg-mist",
          )}
        >
          {locale}
        </Link>
      ))}
    </nav>
  );
}
