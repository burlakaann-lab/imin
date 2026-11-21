import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { NotificationSettingsForm } from "@/components/notifications/settings-form";
import { PushToggle } from "@/components/notifications/push-toggle";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotificationsStore } from "@/lib/notifications/store";

export default async function NotificationSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings/notifications");
  const t = await getTranslations("notifications");
  const prefs = await (await getNotificationsStore()).getPrefs(user.id);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">{t("settings.title")}</h1>
      <PushToggle publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null} />
      <NotificationSettingsForm prefs={prefs} />
    </div>
  );
}
