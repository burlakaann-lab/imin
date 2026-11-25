import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { QuizFunnel } from "@/components/quiz/quiz-funnel";
import { FOUNDERS, PLANS } from "@/config/plans";
import { getCurrentUser } from "@/lib/auth/session";
import { getPlansStore } from "@/lib/plans/store";
import { founderSpotsLeft } from "@/lib/plans/rules";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("quiz.meta");
  return { title: t("title"), description: t("description") };
}

/** Лендінг-квіз для реклами: питання про самотні вечори, підсумок і пропозиція 3 місяці Premium. */
export default async function StartPage() {
  const user = await getCurrentUser();
  const spotsLeft = await (
    await getPlansStore()
  )
    .registeredCount()
    .then(founderSpotsLeft)
    .catch(() => FOUNDERS.limit);
  return (
    <QuizFunnel
      spotsLeft={spotsLeft}
      limit={FOUNDERS.limit}
      monthPrice={PLANS.premium.pricePerMonthPln}
      months={FOUNDERS.premiumMonths}
      signedIn={Boolean(user)}
    />
  );
}
