import type { Metadata } from "next";

// Друга версія квізу для реклами: готова сторінка в рамці, щоб піксель, cookie й мітки реклами лишились нашими.
export const metadata: Metadata = {
  title: "Find your people in Warsaw | imin",
  robots: { index: false, follow: false },
};

export default function StartTwoPage() {
  return (
    <iframe src="/start2-quiz.html" title="imin" className="fixed inset-0 h-dvh w-full border-0" />
  );
}
