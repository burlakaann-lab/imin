import type { Report } from "@/lib/safety/types";
import type { Mail } from "./send";

/** Лист адміну про нову скаргу. Без імені того, хто скаржиться: решту видно в /admin. */
export function reportMail(
  report: Pick<Report, "targetType" | "reason" | "comment">,
  siteUrl: string,
  to: string[],
): Mail {
  const lines = [
    `New report on Imin: ${report.targetType}, reason: ${report.reason}.`,
    report.comment ? `Comment: ${report.comment}` : null,
    `Review it: ${siteUrl.replace(/\/$/, "")}/admin`,
  ].filter(Boolean) as string[];
  return { to, subject: `Imin: new report (${report.targetType})`, text: lines.join("\n\n") };
}
