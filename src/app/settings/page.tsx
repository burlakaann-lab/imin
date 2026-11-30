import Link from "next/link";
import { InstallPrompt } from "@/components/install-prompt";
import { CardManager } from "@/components/account/card-manager";
import { DeleteAccountForm } from "@/components/account/delete-form";
import { getTranslations } from "next-intl/server";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { PhoneForm } from "@/components/auth/phone-form";
import { primaryButtonClass } from "@/components/auth/field";
import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { mockAuthEnabled } from "@/lib/auth/mode";
import { getEventsStore } from "@/lib/events/store";

function Status({ ok, label }: { ok: boolean; label: string }) {
  const Icon = ok ? CheckCircle2 : CircleAlert;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
        ok ? "bg-mint text-mint-ink" : "bg-amber text-amber-ink"
      }`}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}

export default async function SettingsPage() {
  const t = await getTranslations("settings");
  const tn = await getTranslations("notifications");
  const ta = await getTranslations("account");
  const user = await getCurrentUser();
  if (!user) return null; // proxy.ts уже відправив би на /login
  const card = await (await getEventsStore()).getCard(user.id).catch(() => null);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>

      <section className="bg-surface border-border flex flex-col gap-4 rounded-2xl border p-5">
        <h2 className="font-display text-lg font-bold">{t("account")}</h2>
        <dl className="flex flex-col gap-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-muted">{t("email")}</dt>
            <dd className="flex items-center gap-2 font-medium">
              {user.email ?? "—"}
              {user.email && (
                <Status
                  ok={user.emailConfirmed}
                  label={user.emailConfirmed ? t("confirmed") : t("notConfirmed")}
                />
              )}
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-muted">{t("phone")}</dt>
            <dd className="flex items-center gap-2 font-medium">
              {user.phone ?? "—"}
              {user.phone && (
                <Status
                  ok={user.phoneConfirmed}
                  label={user.phoneConfirmed ? t("confirmed") : t("notConfirmed")}
                />
              )}
            </dd>
          </div>
        </dl>
        {mockAuthEnabled && <p className="text-muted text-xs">{t("mockNote")}</p>}
      </section>

      <Link
        href="/premium"
        className="bg-surface border-border font-display rounded-2xl border p-5 text-lg font-bold"
      >
        {t("plan")}
      </Link>

      <Link
        href="/settings/notifications"
        className="bg-surface border-border font-display rounded-2xl border p-5 text-lg font-bold"
      >
        {tn("settings.link")}
      </Link>

      {!user.phone && (mockAuthEnabled || process.env.NEXT_PUBLIC_PHONE_AUTH === "true") && (
        <section className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-5">
          <h2 className="font-display text-lg font-bold">{t("addPhone")}</h2>
          <p className="text-muted text-sm">{t("addPhoneHint")}</p>
          <PhoneForm mode="link" next="/settings" />
        </section>
      )}

      <section className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-5">
        <h2 className="font-display text-lg font-bold">{t("install")}</h2>
        <InstallPrompt variant="card" />
      </section>

      <section className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-5">
        <h2 className="font-display text-lg font-bold">{t("card.title")}</h2>
        <CardManager
          card={
            card
              ? { brand: card.brand, last4: card.last4, verified: Boolean(card.verifiedAt) }
              : null
          }
        />
      </section>

      <form action={signOut}>
        <button type="submit" className={primaryButtonClass}>
          {t("signOut")}
        </button>
      </form>

      <section className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-5">
        <h2 className="font-display text-lg font-bold">{ta("title")}</h2>
        <p className="text-muted text-sm">{ta("exportHint")}</p>
        <a
          href="/api/account/export"
          download
          className="border-border w-fit rounded-xl border px-4 py-2.5 text-sm font-semibold"
        >
          {ta("export")}
        </a>
        <h3 className="mt-2 font-semibold">{ta("deleteTitle")}</h3>
        <p className="text-muted text-sm">{ta("deleteHint")}</p>
        <DeleteAccountForm />
        <p className="text-muted text-xs">
          <Link href="/terms" className="underline">
            {ta("terms")}
          </Link>{" "}
          ·{" "}
          <Link href="/privacy" className="underline">
            {ta("privacy")}
          </Link>
        </p>
      </section>
    </div>
  );
}
