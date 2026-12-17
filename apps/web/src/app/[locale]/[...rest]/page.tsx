import { notFound } from "next/navigation";

/** Unknown paths under a locale render the branded, translated 404 instead of Next's bare one. */
export default function CatchAll() {
  notFound();
}
