"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";

/** Ends the staff session on this device (advisors often use shared office computers). */
export function SignOutButton() {
  const t = useTranslations("common");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await authClient.signOut();
          router.replace("/staff/sign-in");
          router.refresh();
        })
      }
      className="btn btn-ghost"
    >
      {t("signOut")}
    </button>
  );
}
