import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { isVerified } from "@/lib/social/verified";

function Row({
  label,
  value,
  ok,
  okLabel,
  badLabel,
}: {
  label: string;
  value: string;
  ok: boolean;
  okLabel: string;
  badLabel: string;
}) {
  const Icon = ok ? CheckCircle2 : CircleAlert;
  return (
    <li className="bg-surface border-border flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
      <div className="min-w-0">
        <p className="text-muted text-xs">{label}</p>
        <p className="truncate font-medium">{value}</p>
      </div>
      <span
        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
          ok ? "bg-mint text-mint-ink" : "bg-amber text-amber-ink"
        }`}
      >
        <Icon className="size-3.5" aria-hidden />
        {ok ? okLabel : badLabel}
      </span>
    </li>
  );
}

export default async function VerificationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/verification");
  const t = await getTranslations("verification");
  const ready = isVerified(user);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
      <p className="text-muted">{t("intro")}</p>
      <ul className="flex flex-col gap-2">
        <Row
          label={t("email")}
          value={user.email ?? t("missing")}
          ok={user.emailConfirmed}
          okLabel={t("confirmed")}
          badLabel={t("notConfirmed")}
        />
        <Row
          label={t("phone")}
          value={user.phone ?? t("missing")}
          ok={user.phoneConfirmed}
          okLabel={t("confirmed")}
          badLabel={t("notConfirmed")}
        />
      </ul>
      {ready ? (
        <p className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium">
          {t("ready")}
        </p>
      ) : (
        <>
          <p className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">{t("why")}</p>
          <Link
            href="/settings"
            className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-center font-semibold"
          >
            {user.phone ? t("toSettings") : t("addPhone")}
          </Link>
        </>
      )}
      <p className="text-muted text-sm">{t("cardNote")}</p>
    </div>
  );
}
