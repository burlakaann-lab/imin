import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ResetForm } from "@/components/auth/forgot-form";
import { getCurrentUser } from "@/lib/auth/session";

export default async function ResetPasswordPage() {
  // Сюди ведe посилання з листа: /auth/callback уже створив сесію. Без неї показувати форму нема сенсу.
  const user = await getCurrentUser();
  if (!user) redirect("/forgot-password");
  const t = await getTranslations("auth");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-extrabold">{t("resetTitle")}</h1>
      <ResetForm />
    </div>
  );
}
