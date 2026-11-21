import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ForgotForm } from "@/components/auth/forgot-form";

export default async function ForgotPasswordPage() {
  const t = await getTranslations("auth");
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-extrabold">{t("forgotTitle")}</h1>
      <p className="text-muted">{t("forgotHint")}</p>
      <ForgotForm />
      <Link href="/login" className="text-primary text-center text-sm font-semibold underline">
        {t("backToLogin")}
      </Link>
    </div>
  );
}
