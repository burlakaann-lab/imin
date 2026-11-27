import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { TrackerLoginForm } from "@/components/admin/tracker-login-form";
import { TRACKER_COOKIE, trackerConfigured, trackerSessionOk } from "@/lib/ads/tracker-auth";

export const metadata: Metadata = { title: "Ad tracker", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function TrackerLoginPage() {
  if (!trackerConfigured()) notFound();
  if (await trackerSessionOk((await cookies()).get(TRACKER_COOKIE)?.value)) redirect("/tracker");
  const t = await getTranslations("ads.login");
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 py-10">
      <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
      <TrackerLoginForm />
    </div>
  );
}
