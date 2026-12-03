import type { Metadata } from "next";
import { getLocale } from "next-intl/server";

// Друга версія квізу для реклами: готова сторінка в рамці, щоб піксель, cookie й мітки реклами лишились нашими.
export const metadata: Metadata = {
  title: "Find your people in Warsaw | imin",
  robots: { index: false, follow: false },
};

export default async function StartTwoPage() {
  // Мова квізу та сама, що й на сайті (cookie або мова браузера). Перемикач у квізі міняє ту саму cookie.
  const locale = await getLocale();
  return (
    <iframe
      src={`/start2-quiz.html?lang=${locale}`}
      title="imin"
      className="fixed inset-0 h-dvh w-full border-0"
    />
  );
}
