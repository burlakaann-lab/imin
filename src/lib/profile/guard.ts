import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { requiredStepsDone } from "./steps";
import { getStore } from "./store";

/** Для розділів, які потребують заповненої анкети. Незаповнених веде на онбординг. */
export async function requireOnboarded() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const profile = await (await getStore()).get(user.id);
  if (!requiredStepsDone(profile)) redirect("/onboarding");
  return { user, profile };
}
