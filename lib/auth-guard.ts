import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "./session";

/** Wymagane w każdej server action i stronie panelu (akcje są wywoływalne z dowolnej ścieżki). */
export async function requireAuth(): Promise<void> {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) redirect("/login");
}
