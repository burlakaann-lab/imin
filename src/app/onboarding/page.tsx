import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { OFFER_COOKIE } from "@/config/quiz";
import { claimFounderFor } from "@/lib/plans";
import { Wizard } from "@/components/onboarding/wizard";
import { getCurrentUser } from "@/lib/auth/session";
import { STEP_COUNT, nextStep } from "@/lib/profile/steps";
import { getStore } from "@/lib/profile/store";

export default async function OnboardingPage(props: PageProps<"/onboarding">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/onboarding");
  // Прийшов із квізу: пропозицію (3 місяці Premium без картки) відкриваємо одразу після реєстрації.
  if ((await cookies()).get(OFFER_COOKIE)) await claimFounderFor(user.id).catch(() => null);
  const profile = await (await getStore()).get(user.id);
  const params = await props.searchParams;
  const asked = typeof params.step === "string" ? Number(params.step) : NaN;
  const start =
    Number.isInteger(asked) && asked >= 1 && asked <= STEP_COUNT ? asked : nextStep(profile);
  return <Wizard initial={profile} startStep={start} />;
}
