"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { NAV_ITEMS } from "@/components/nav-items";
import { Wordmark } from "@/components/wordmark";
import { isChatPath } from "@/lib/nav-visibility";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function BellLink({ unread, block = false }: { unread: number | null; block?: boolean }) {
  const t = useTranslations("notifications");
  const at = useTranslations("auth");
  // Гість: замість дзвінка посилання на вхід.
  if (unread === null)
    return (
      <Link
        href="/login"
        className={`bg-primary text-primary-ink rounded-full px-4 py-1.5 text-center text-sm font-semibold ${
          block ? "w-full py-2.5" : ""
        }`}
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

function NavBadge({ count, floating = false }: { count: number; floating?: boolean }) {
  const t = useTranslations("nav");
  if (count <= 0) return null;
  return (
    <span
      data-testid="nav-badge"
      aria-label={t("unread", { count })}
      className={`rounded-full bg-red-600 px-1 text-center text-[10px] leading-4 font-bold text-white ${
        floating ? "absolute top-1 right-2 min-w-4" : "ml-auto min-w-5"
      }`}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}

/** Мобільна версія: нижня панель. Десктоп: ліва колонка й центрований вміст. */
export function AppShell({
  children,
  unread,
  badges,
}: {
  children: React.ReactNode;
  unread: number | null;
  badges: { requests: number; communities: number };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations();
  const signedIn = unread !== null;

  // Цифри на значках оновлюються без перезавантаження, поки сторінка відкрита.
  useEffect(() => {
    if (!signedIn) return;
    const id = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 45_000);
    return () => clearInterval(id);
  }, [signedIn, router]);
  // У чатах жест «вниз» ховає нижню панель, жест «вгору» повертає її. Слухаємо жести, а не позицію,
  // тому працює і для сторінки, і для внутрішнього списку повідомлень, і не реагує на автопрокрутку чату.
  const [hiddenOn, setHiddenOn] = useState<string | null>(null);
  const chatPage = isChatPath(pathname);
  const navHidden = chatPage && hiddenOn === pathname;
  const setNavHidden = (hide: boolean) => setHiddenOn(hide ? pathname : null);
  useEffect(() => {
    if (!chatPage) return;
    let touchY = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 2) setNavHidden(e.deltaY > 0);
    };
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      const dy = touchY - (e.touches[0]?.clientY ?? touchY);
      if (Math.abs(dy) > 10) {
        setNavHidden(dy > 0);
        touchY = e.touches[0].clientY;
      }
    };
    const opts = { passive: true } as const;
    window.addEventListener("wheel", onWheel, opts);
    window.addEventListener("touchstart", onTouchStart, opts);
    window.addEventListener("touchmove", onTouchMove, opts);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatPage, pathname]);
  // Поле вводу в чаті стежить за панеллю через змінну --nav-offset.
  useEffect(() => {
    document.documentElement.dataset.nav = navHidden ? "hidden" : "shown";
    return () => void delete document.documentElement.dataset.nav;
  }, [navHidden]);
  const badgeOf = (key: string) =>
    key === "requests" ? badges.requests : key === "communities" ? badges.communities : 0;

  // Друга версія квізу малює сторінку сама, у рамці на весь екран.
  if (pathname === "/start2") return <>{children}</>;

  if (
    [
      "/login",
      "/signup",
      "/forgot-password",
      "/reset-password",
      "/start",
      "/tracker/login",
    ].includes(pathname)
  ) {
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
        <nav aria-label={t("nav.main")} className="flex flex-col gap-1">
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
                <NavBadge count={badgeOf(key)} />
              </Link>
            );
          })}
        </nav>
        <div className="border-border flex flex-col gap-3 border-t pt-4">
          <BellLink unread={unread} block />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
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
        <main id="content" className="flex-1 px-4 pt-6 pb-36 md:px-10 md:pt-10 md:pb-10">
          <div className="mx-auto w-full max-w-2xl">{children}</div>
        </main>
      </div>

      <nav
        aria-label={t("nav.main")}
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] transition-transform duration-300 md:hidden ${
          navHidden ? "translate-y-[150%]" : ""
        }`}
      >
        <div className="mx-auto flex w-full max-w-md items-center gap-2">
          {/* Широка панель: кожен пункт займає рівну частку, з іконкою й підписом. */}
          <div className="bg-fill pointer-events-auto flex flex-1 items-center gap-1 rounded-full p-1.5 shadow-[0_10px_24px_-12px_rgba(0,0,0,0.4)]">
            {NAV_ITEMS.filter((item) => item.key !== "discover").map(
              ({ href, key, icon: Icon }) => {
                const active = isActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[10px] leading-none font-semibold transition-colors min-[380px]:text-[11px] ${
                      active ? "bg-ink text-bg" : "text-body"
                    }`}
                  >
                    <Icon className="size-[1.4rem]" aria-hidden />
                    <span className="max-w-full truncate">{t(`nav.${key}`)}</span>
                    <NavBadge count={badgeOf(key)} floating />
                  </Link>
                );
              },
            )}
          </div>
          {/* Кругла кнопка зі зірочками веде до підбору людей (метчів). */}
          <Link
            href="/discover"
            aria-label={t("nav.discover")}
            aria-current={isActive(pathname, "/discover") ? "page" : undefined}
            className={`pointer-events-auto flex size-[4.25rem] shrink-0 items-center justify-center rounded-full shadow-[0_10px_24px_-10px_rgba(217,72,43,0.7)] transition-transform active:scale-95 ${
              isActive(pathname, "/discover") ? "bg-ink text-bg" : "bg-primary text-primary-ink"
            }`}
          >
            <Sparkles className="size-7" aria-hidden />
          </Link>
        </div>
      </nav>
    </div>
  );
}
