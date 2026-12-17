import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";

/** Old address of the results page. */
export default async function DonePage() {
  return redirect({ href: "/report", locale: await getLocale() });
}
