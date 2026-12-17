import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-6 px-5 py-16"
    >
      <Logo />
      <p className="border-l-8 border-orange pl-4 text-7xl font-bold text-navy tabular-nums">404</p>
      <h1 className="text-3xl">{t("title")}</h1>
      <p className="text-muted">{t("body")}</p>
      <ButtonLink href="/">{t("back")}</ButtonLink>
    </main>
  );
}
