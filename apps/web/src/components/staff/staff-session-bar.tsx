import { getSession } from "@/lib/session";
import { SignOutButton } from "./sign-out-button";

/** Shown on staff pages once signed in. Reads the session cookie: render inside Suspense. */
export async function StaffSessionBar() {
  const session = await getSession();
  if (!session) return null;
  return (
    <div className="mx-auto flex w-full max-w-6xl justify-end px-5 pt-4 sm:px-8">
      <SignOutButton />
    </div>
  );
}
