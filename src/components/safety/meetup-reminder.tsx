import Link from "next/link";
import { useTranslations } from "next-intl";

/** Нагадування перед зустріччю: показуємо біля запису на подію й у чаті. */
export function MeetupReminder() {
  const t = useTranslations("safety.reminder");
  return (
    <aside className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
      {t("text")}{" "}
      <Link href="/safety" className="font-semibold underline">
        {t("link")}
      </Link>
    </aside>
  );
}
