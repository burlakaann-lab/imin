"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Flag } from "lucide-react";
import { useTranslations } from "next-intl";
import { blockUserAction, reportAction, unblockUserAction } from "@/lib/safety/actions";
import { REPORT_COMMENT_MAX } from "@/lib/safety/rules";
import { REPORT_REASONS } from "@/lib/safety/types";

type Props = {
  targetType: "user" | "event" | "community" | "message";
  targetId: string;
  /** Для людей: додає кнопку блокування. */
  blockUserId?: string;
  context?: string | null;
  /** Лише іконка (для окремих повідомлень). */
  compact?: boolean;
};

export function ReportBlock({ targetType, targetId, blockUserId, context, compact }: Props) {
  const t = useTranslations("safety");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "reported" | "blocked" | string>("idle");
  const [pending, start] = useTransition();

  function submitReport() {
    start(async () => {
      const result = await reportAction({ targetType, targetId, reason, comment, context });
      setStatus(result.ok ? "reported" : `error:${result.error}`);
    });
  }

  function block() {
    start(async () => {
      await blockUserAction(blockUserId!);
      setStatus("blocked");
      router.refresh();
    });
  }

  return (
    <div className="text-sm">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={compact ? t(`report.${targetType}`) : undefined}
        className="text-muted hover:text-ink inline-flex items-center gap-1 underline-offset-2 hover:underline"
      >
        <Flag className="size-4" aria-hidden />
        {!compact && t(`report.${targetType}`)}
      </button>
      {open && (
        <div className="bg-surface border-border mt-2 flex flex-col gap-2 rounded-xl border p-3">
          {status === "reported" ? (
            <p role="status">{t("reported")}</p>
          ) : status === "blocked" ? (
            <p role="status">{t("blockedDone")}</p>
          ) : (
            <>
              <label className="flex flex-col gap-1">
                {t("reason")}
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="border-border bg-bg rounded-lg border px-3 py-2"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {t(`reasons.${r}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                {t("comment")}
                <textarea
                  value={comment}
                  maxLength={REPORT_COMMENT_MAX}
                  onChange={(e) => setComment(e.target.value)}
                  rows={2}
                  className="border-border bg-bg rounded-lg border px-3 py-2"
                />
              </label>
              {status.startsWith("error:") && (
                <p role="alert" className="bg-amber text-amber-ink rounded-lg px-3 py-2">
                  {t(`errors.${status.slice(6)}`)}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={submitReport}
                  className="bg-primary text-primary-ink rounded-lg px-3 py-2 font-semibold disabled:opacity-50"
                >
                  {t("send")}
                </button>
                {blockUserId && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={block}
                    className="border-border rounded-lg border px-3 py-2 font-semibold"
                  >
                    {t("block")}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function UnblockButton({ userId }: { userId: string }) {
  const t = useTranslations("safety");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await unblockUserAction(userId);
          router.refresh();
        })
      }
      className="border-border rounded-lg border px-3 py-2 text-sm font-semibold"
    >
      {t("unblock")}
    </button>
  );
}
