"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { NAV_ITEMS } from "@/components/nav-items";
import { Wordmark } from "@/components/wordmark";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function BellLink({ unread }: { unread: number | null }) {
  const t = useTranslations("notifications");
  const at = useTranslations("auth");
  // Гість: замість дзвінка посилання на вхід.
  if (unread === null)
    return (
      <Link
        href="/login"
        className="bg-primary text-primary-ink rounded-full px-4 py-1.5 text-sm font-semibold"
      >
        {at("signIn")}
      </Link>
    );
  return (
    <Link
      href="/notifications"
      aria-label={unread > 0 ? `${t("bell")}, ${t("unread", { count: unread })}` : t("bell")}
      className="relative p-2"
    >
      <Bell className="size-5" aria-hidden />
      {unread > 0 && (
        <span
          data-testid="unread-badge"
          className="bg-primary text-primary-ink absolute top-0 right-0 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-bold"
        >
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}

/** Мобільна версія: нижня панель. Десктоп: ліва колонка й центрований вміст. */
export function AppShell({
  children,
  unread,
}: {
  children: React.ReactNode;
  unread: number | null;
}) {
  const pathname = usePathname();
  const t = useTranslations();

  if (["/login", "/signup", "/forgot-password", "/reset-password"].includes(pathname)) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Home">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
        <main id="content">{children}</main>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl">
      <a
        href="#content"
        className="bg-surface sr-only rounded px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        {t("common.skipToContent")}
      </a>

      <aside className="border-border sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r p-6 md:flex">
        <Link href="/" aria-label="Home">
          <Wordmark />
        </Link>
        <nav aria-label={t("nav.main")} className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map(({ href, key, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? "bg-primary text-primary-ink" : "text-ink hover:bg-surface"
                }`}
              >
                <Icon className="size-5" aria-hidden />
                {t(`nav.${key}`)}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
          <BellLink unread={unread} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between px-4 pt-4 md:hidden">
          <Link href="/" aria-label="Home">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <LanguageSwitcher />
            <BellLink unread={unread} />
          </div>
        </header>
        <main id="content" className="flex-1 px-4 pt-6 pb-28 md:px-10 md:pt-10 md:pb-10">
          <div className="mx-auto w-full max-w-2xl">{children}</div>
        </main>
      </div>

      <nav
        aria-label={t("nav.main")}
        className="border-border bg-surface/95 fixed inset-x-0 bottom-0 z-40 flex border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {NAV_ITEMS.map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
                active ? "text-primary" : "text-muted"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? "bg-primary/15" : ""
                }`}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              {t(`nav.${key}`)}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
