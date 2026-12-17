import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LocaleSwitch } from "./locale-switch";
import { Logo } from "./logo";
import { ButtonLink } from "./ui/button";

export async function SiteHeader() {
  const t = await getTranslations("common");
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div aria-hidden className="h-1 bg-navy" />
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:h-[4.5rem] sm:px-8">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-3">
          {/* The switch reads the URL, which dynamic routes only know at request time. */}
          <Suspense fallback={<div aria-hidden className="h-[3.25rem] w-[6.25rem]" />}>
            <LocaleSwitch />
          </Suspense>
          <ButtonLink href="/start" variant="ghost" className="hidden px-4 sm:inline-flex">
            {t("start")}
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
