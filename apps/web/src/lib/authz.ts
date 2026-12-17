/**
 * The single authorization check used by every route handler and server action.
 * Mirrors the roles and permissions table in docs/design.md.
 */
import type { Role } from "@quiz/db";

export type Action =
  | "test:take"
  | "result:read"
  | "result:read-personality"
  | "result:share"
  | "feedback:give"
  | "advising:list"
  | "stats:read"
  | "content:edit"
  | "models:switch"
  | "choices:import"
  | "research:export"
  | "audit:read";

export type Resource = {
  ownerId?: string;
  sharedWith?: { userId: string; scope: "scores" | "full" }[];
};

/**
 * Staff sign in and carry a database role. Students have no account: they are a "participant",
 * identified by the attempt their private browser cookie unlocks, so `id` is the attempt id.
 */
export type ActorRole = Role | "participant";
export type Actor = { id: string; role: ActorRole };

const ROLE_ACTIONS: Record<ActorRole, readonly Action[]> = {
  participant: [
    "test:take",
    "result:read",
    "result:read-personality",
    "result:share",
    "feedback:give",
  ],
  student: [], // legacy accounts from before students stopped signing in; no access

  advisor: ["result:read", "result:read-personality", "advising:list"],
  dean: ["stats:read"],
  admin: ["stats:read", "content:edit", "models:switch", "choices:import", "audit:read"],
  researcher: ["research:export"],
};

export function authorize(
  actor: Actor | null | undefined,
  action: Action,
  resource?: Resource,
): boolean {
  if (!actor) return false;
  if (!ROLE_ACTIONS[actor.role].includes(action)) return false;

  if (action === "result:read" || action === "result:read-personality") {
    if (!resource) return false;
    // For a participant, ownerId is the attempt id.
    if (resource.ownerId === actor.id) return actor.role === "participant";
    if (actor.role !== "advisor") return false;
    const grant = resource.sharedWith?.find((g) => g.userId === actor.id);
    if (!grant) return false;
    return action === "result:read" || grant.scope === "full";
  }
  return true;
}

export class ForbiddenError extends Error {
  constructor() {
    super("forbidden");
    this.name = "ForbiddenError";
  }
}

/** Throws instead of returning false, for handlers that prefer early exits. */
export function assertAuthorized(
  actor: Actor | null | undefined,
  action: Action,
  resource?: Resource,
): asserts actor is Actor {
  if (!authorize(actor, action, resource)) throw new ForbiddenError();
}
