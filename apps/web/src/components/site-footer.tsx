import { getTranslations } from "next-intl/server";
import { Logo } from "./logo";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  return (
    <footer className="bg-navy text-white/80">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-10 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div className="flex flex-col gap-4">
          <Logo tone="white" />
          <p className="text-sm">
            {t("school")}
            <br />
            {t("university")}
          </p>
        </div>
        <ul className="flex gap-6 text-sm font-medium">
          <li>
            <a
              className="inline-flex min-h-12 items-center hover:text-white"
              href="https://www.smu.tn/medtech"
            >
              smu.tn/medtech
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
