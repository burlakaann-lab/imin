import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/lib/auth/session";
import { markAllReadAction, markReadAction } from "@/lib/notifications/actions";
import { getNotificationsStore } from "@/lib/notifications/store";
import { renderNotification } from "@/lib/notifications/text";
import { formatWarsaw } from "@/lib/events/time";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/notifications");
  const t = await getTranslations("notifications");
  const locale = await getLocale();
  const items = await (await getNotificationsStore()).listForUser(user.id, 50);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
        <Link
          href="/settings/notifications"
          className="text-primary text-sm font-semibold underline"
        >
          {t("settings.link")}
        </Link>
      </header>
      {items.some((n) => n.readAt === null) && (
        <form action={markAllReadAction}>
          <button className="border-border rounded-xl border px-4 py-2 text-sm font-semibold">
            {t("markAllRead")}
          </button>
        </form>
      )}
      {items.length === 0 && <p className="text-muted">{t("empty")}</p>}
      <ul className="flex flex-col gap-2">
        {items.map((n) => {
          const text = renderNotification(locale, n);
          return (
            <li key={n.id} data-unread={n.readAt === null}>
              <form
                action={async () => {
                  "use server";
                  await markReadAction(n.id);
                  redirect(n.url);
                }}
              >
                <button
                  className={`border-border w-full rounded-2xl border p-4 text-left ${n.readAt === null ? "bg-surface" : "opacity-70"}`}
                >
                  <span className="block font-semibold">{text.title}</span>
                  {text.body && <span className="text-muted block text-sm">{text.body}</span>}
                  <span className="text-muted mt-1 block text-xs">
                    {formatWarsaw(n.createdAt, locale)}
                  </span>
                </button>
              </form>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
