import { schema } from "@quiz/db";
import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { Suspense } from "react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { getDb } from "@/lib/db";
import { hashToken } from "@/lib/participant";
import { answerFollowup } from "./actions";

const CHOICES = ["SE", "CSE", "RE", "other", "undecided"] as const;

async function Followup({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const t = await getTranslations("followup");
  const tc = await getTranslations("common");
  const [row] =
    token.length >= 20 && token.length <= 100
      ? await getDb()
          .select({ answeredAt: schema.followup.answeredAt })
          .from(schema.followup)
          .where(eq(schema.followup.tokenHash, hashToken(token)))
          .limit(1)
      : [];

  if (!row) return <p className="text-lg text-ink">{t("invalid")}</p>;
  if (row.answeredAt) {
    return (
      <p role="status" className="text-lg font-medium text-green">
        {t("thanks")}
      </p>
    );
  }
  return (
    <form action={answerFollowup} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      {CHOICES.map((c) => (
        <button
          key={c}
          type="submit"
          name="choice"
          value={c}
          className="btn btn-ghost justify-start"
        >
          {c === "other" || c === "undecided" ? t(c) : tc(`programs.${c}`)}
        </button>
      ))}
    </form>
  );
}

export default async function FollowupPage({ params }: { params: Promise<{ token: string }> }) {
  const t = await getTranslations("followup");
  return (
    <section className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-5 py-12 sm:px-8 sm:py-20">
      <Eyebrow>{t("eyebrow")}</Eyebrow>
      <h1 className="text-3xl sm:text-4xl">{t("title")}</h1>
      <p className="leading-relaxed text-muted">{t("lead")}</p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-sm bg-mist" />}>
        <Followup params={params} />
      </Suspense>
    </section>
  );
}
