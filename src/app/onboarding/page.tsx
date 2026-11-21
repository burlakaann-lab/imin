import { redirect } from "next/navigation";
import { Wizard } from "@/components/onboarding/wizard";
import { getCurrentUser } from "@/lib/auth/session";
import { STEP_COUNT, nextStep } from "@/lib/profile/steps";
import { getStore } from "@/lib/profile/store";

export default async function OnboardingPage(props: PageProps<"/onboarding">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/onboarding");
  const profile = await (await getStore()).get(user.id);
  const params = await props.searchParams;
  const asked = typeof params.step === "string" ? Number(params.step) : NaN;
  const start =
    Number.isInteger(asked) && asked >= 1 && asked <= STEP_COUNT ? asked : nextStep(profile);
  return <Wizard initial={profile} startStep={start} />;
}
