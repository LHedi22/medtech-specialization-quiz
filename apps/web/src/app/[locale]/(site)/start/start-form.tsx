"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { ArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Toggle } from "@/components/ui/toggle";
import type { StartState } from "@/lib/start-input";
import { startTest } from "./actions";

export function StartForm({ locale }: { locale: "en" | "fr" }) {
  const t = useTranslations("start");
  const [state, action, pending] = useActionState<StartState, FormData>(startTest, {});
  const [research, setResearch] = useState(false);
  const [contact, setContact] = useState(false);

  return (
    <form action={action} className="flex animate-rise flex-col gap-6 [animation-delay:80ms]">
      <input type="hidden" name="locale" value={locale} />
      {/* Honeypot for bots: hidden from people and from assistive technology. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <Field
        label={t("emailLabel")}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        defaultValue={state.email}
        hint={t("emailHint")}
        error={state.error === "email" ? t("errors.email") : null}
      />

      <div className="flex flex-col gap-2">
        <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xs border border-line bg-mist p-4 text-sm leading-relaxed text-ink">
          <input
            type="checkbox"
            name="consent"
            required
            aria-describedby={state.error === "consent" ? "consent-error" : undefined}
            aria-invalid={state.error === "consent" ? true : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 accent-teal"
          />
          <span>{t("consent")}</span>
        </label>
        {state.error === "consent" && (
          <p id="consent-error" role="alert" className="text-sm font-medium text-danger">
            {t("errors.consent")}
          </p>
        )}
      </div>

      <div className="flex flex-col divide-y divide-line border-y border-line">
        <input type="hidden" name="research" value={research ? "on" : "off"} />
        <input type="hidden" name="contact" value={contact ? "on" : "off"} />
        <Toggle
          label={t("research.label")}
          description={t("research.description")}
          checked={research}
          onChange={setResearch}
        />
        <Toggle
          label={t("contact.label")}
          description={t("contact.description")}
          checked={contact}
          onChange={setContact}
        />
      </div>

      {(state.error === "generic" || state.error === "busy" || state.error === "emailBusy") && (
        <p role="alert" className="text-sm font-medium text-danger">
          {t(`errors.${state.error}`)}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {t("submit")}
        <ArrowRight />
      </Button>

      <ul className="flex flex-col gap-2 text-sm text-muted">
        {(["time", "pause", "screen"] as const).map((k) => (
          <li key={k} className="flex items-center gap-2">
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />
            {t(`facts.${k}`)}
          </li>
        ))}
      </ul>
    </form>
  );
}
