import Script from "next/script";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { APP_NAME } from "@/config/app";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { CookieBanner } from "@/components/legal/cookie-banner";
import { MetaPixel } from "@/components/meta-pixel";
import { NavFeedback } from "@/components/nav-feedback";
import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth/session";
import { getNavBadges, type NavBadges } from "@/lib/chat/inbox";
import { getNotificationsStore } from "@/lib/notifications/store";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "cyrillic"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("title", { appName: APP_NAME }),
    description: t("description"),
    applicationName: APP_NAME,
    icons: { apple: "/icons/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
    // Підтвердження домену в Meta Business (мета-тег, який дає Meta).
    other: { "facebook-domain-verification": "woo9qo7og7l815cfwxb48urysl6cfc" },
  };
}

// Ставить збережену тему до першого малювання, щоб не було спалаху.
const THEME_SCRIPT = `try{document.documentElement.dataset.theme=localStorage.getItem('imin-theme')==='dark'?'dark':'light'}catch(e){}`;

export const viewport: Viewport = {
  themeColor: "#faf9f6",
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const user = await getCurrentUser();
  let unread: number | null = null;
  let badges: NavBadges = { requests: 0, communities: 0 };
  if (user) {
    [unread, badges] = await Promise.all([
      (await getNotificationsStore()).unreadCount(user.id).catch(() => 0),
      getNavBadges(user.id).catch(() => badges),
    ]);
  }
  return (
    <html
      lang={locale}
      className={`${inter.variable} h-full antialiased`}
      data-theme="light"
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <Script id="imin-theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <NextIntlClientProvider>
          <ServiceWorkerRegister />
          <CookieBanner />
          <MetaPixel />
          <NavFeedback />
          <AppShell unread={unread} badges={badges}>
            {children}
          </AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
