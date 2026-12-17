"use server";

import { schema } from "@quiz/db";
import { and, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { hashToken } from "@/lib/participant";
import { allow, clientIp, RULES } from "@/lib/rate-limit";

const Input = z.object({
  token: z.string().min(20).max(100),
  choice: z.enum(["SE", "CSE", "RE", "other", "undecided"]),
});

/** Records the one-year answer. The emailed token is the only key, and it answers once. */
export async function answerFollowup(form: FormData): Promise<void> {
  const input = Input.safeParse(Object.fromEntries(form));
  if (!input.success || !(await allow(RULES.reportAction, await clientIp()))) return;
  await getDb()
    .update(schema.followup)
    .set({ choice: input.data.choice, answeredAt: new Date() })
    .where(
      and(
        eq(schema.followup.tokenHash, hashToken(input.data.token)),
        isNull(schema.followup.answeredAt),
      ),
    );
  refresh();
}
