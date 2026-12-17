import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { redirect } from "@/i18n/navigation";
import { type Action, type Actor, authorize } from "@/lib/authz";
import { getSession, toActor } from "@/lib/session";

/**
 * Signs staff in and checks one permission before rendering a staff page.
 * Must sit inside a Suspense boundary (it reads the session cookie).
 */
export async function StaffGate({
  action,
  children,
}: {
  action: Action;
  children: (actor: Actor) => ReactNode;
}) {
  const session = await getSession();
  const locale = await getLocale();
  if (!session) return redirect({ href: "/staff/sign-in", locale });
  const actor = toActor(session);
  if (!actor || !authorize(actor, action)) {
    const t = await getTranslations("staff");
    return <p className="rounded-sm bg-mist p-5 font-semibold text-navy">{t("forbidden")}</p>;
  }
  return children(actor);
}
