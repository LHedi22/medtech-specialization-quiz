/**
 * The single authorization check used by every route handler and server action.
 * Mirrors the roles and permissions table in docs/design.md.
 */
import type { Role } from "@quiz/db";

export type Action =
  | "test:take"
  | "result:read"
  | "result:read-personality"
  | "advising:list"
  | "stats:read"
  | "content:edit"
  | "models:switch"
  | "choices:import"
  | "research:export";

export type Resource = {
  ownerId?: string;
  sharedWith?: { userId: string; scope: "scores" | "full" }[];
};

export type Actor = { id: string; role: Role };

const ROLE_ACTIONS: Record<Role, readonly Action[]> = {
  student: ["test:take", "result:read", "result:read-personality"],
  advisor: ["result:read", "result:read-personality", "advising:list"],
  dean: ["stats:read"],
  admin: ["stats:read", "content:edit", "models:switch", "choices:import"],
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
    if (resource.ownerId === actor.id) return actor.role === "student";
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
