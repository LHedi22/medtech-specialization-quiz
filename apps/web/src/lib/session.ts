import "server-only";
import { headers } from "next/headers";
import type { Actor } from "./authz";
import { getAuth } from "./auth";

/** Current session or null. Must be called inside a Suspense boundary (it reads headers). */
export async function getSession() {
  const requestHeaders = await headers(); // first, so prerendering stops here
  return getAuth().api.getSession({ headers: requestHeaders });
}

export function toActor(session: Awaited<ReturnType<typeof getSession>>): Actor | null {
  if (!session) return null;
  return { id: session.user.id, role: (session.user.role ?? "student") as Actor["role"] };
}
