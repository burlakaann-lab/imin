import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { APP_NAME } from "@/config/app";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { CookieBanner } from "@/components/legal/cookie-banner";
import { AppShell } from "@/components/app-shell";
import { getCurrentUser } from "@/lib/auth/session";
import { getNotificationsStore } from "@/lib/notifications/store";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "cyrillic"] });
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("title", { appName: APP_NAME }),
    description: t("description"),
    applicationName: APP_NAME,
    icons: { apple: "/icons/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf5ea" },
    { media: "(prefers-color-scheme: dark)", color: "#17120f" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const user = await getCurrentUser();
  let unread: number | null = null;
  if (user) unread = await (await getNotificationsStore()).unreadCount(user.id).catch(() => 0);
  return (
    <html lang={locale} className={`${inter.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full">
        <NextIntlClientProvider>
          <ServiceWorkerRegister />
          <CookieBanner />
          <AppShell unread={unread}>{children}</AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
