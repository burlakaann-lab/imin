"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ReportBlock } from "@/components/safety/report-block";
import { fetchMessagesAction, sendMessageAction } from "@/lib/social/actions";
import { MESSAGE_MAX } from "@/lib/social/rules";
import type { ChatMessage } from "@/lib/social/types";

const POLL_MS = 4000;

export function ChatView({
  requestId,
  meId,
  initial,
}: {
  requestId: string;
  meId: string;
  initial: ChatMessage[];
}) {
  const t = useTranslations("chat");
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  // Поки Realtime не підключений, нові повідомлення підтягуємо опитуванням.
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const result = await fetchMessagesAction(requestId);
      if (result.ok)
        setMessages((prev) => (result.messages.length === prev.length ? prev : result.messages));
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [requestId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  function send() {
    const body = text.trim();
    if (!body) return;
    setFailed(false);
    startTransition(async () => {
      const result = await sendMessageAction(requestId, body);
      if (result.ok) {
        setMessages(result.messages);
        setText("");
      } else setFailed(true);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex min-h-48 flex-col gap-2" aria-live="polite">
        {messages.length === 0 && (
          <li className="text-muted py-8 text-center text-sm">{t("empty")}</li>
        )}
        {messages.map((m) => {
          const mine = m.senderId === meId;
          return (
            <li
              key={m.id}
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap ${
                mine
                  ? "bg-primary text-primary-ink self-end"
                  : "bg-surface border-border self-start border"
              }`}
            >
              {m.body}
              {!mine && (
                <div className="mt-1">
                  <ReportBlock targetType="message" targetId={m.id} context={requestId} compact />
                </div>
              )}
            </li>
          );
        })}
        <div ref={end} />
      </ul>
      {failed && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-3 py-2 text-sm">
          {t("failed")}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex gap-2"
      >
        <input
          value={text}
          maxLength={MESSAGE_MAX}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          className="border-border bg-surface min-w-0 flex-1 rounded-xl border px-4 py-3 text-base"
        />
        <button
          type="submit"
          disabled={pending || !text.trim()}
          className="bg-primary text-primary-ink rounded-xl px-5 py-3 font-semibold disabled:opacity-50"
        >
          {t("send")}
        </button>
      </form>
    </div>
  );
}
