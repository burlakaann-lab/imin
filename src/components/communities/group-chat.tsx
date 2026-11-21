"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { fetchGroupMessagesAction, sendGroupMessageAction } from "@/lib/communities/actions";
import { COMMUNITY_MESSAGE_MAX } from "@/lib/communities/rules";
import type { CommunityMessage } from "@/lib/communities/types";

const POLL_MS = 4000;

export function GroupChat({
  communityId,
  meId,
  names,
  initial,
}: {
  communityId: string;
  meId: string;
  names: Record<string, string>;
  initial: CommunityMessage[];
}) {
  const t = useTranslations("communities.chat");
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  // Поки Realtime не підключений, нові повідомлення підтягуємо опитуванням.
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const result = await fetchGroupMessagesAction(communityId);
      if (result.ok)
        setMessages((prev) => (result.messages.length === prev.length ? prev : result.messages));
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [communityId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  function send() {
    const body = text.trim();
    if (!body) return;
    setFailed(false);
    start(async () => {
      const result = await sendGroupMessageAction(communityId, body);
      if (result.ok) {
        setMessages(result.messages);
        setText("");
      } else setFailed(true);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex max-h-96 min-h-32 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {messages.length === 0 && (
          <li className="text-muted py-6 text-center text-sm">{t("empty")}</li>
        )}
        {messages.map((m) => {
          const mine = m.senderId === meId;
          return (
            <li
              key={m.id}
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
                mine
                  ? "bg-primary text-primary-ink self-end"
                  : "bg-surface border-border self-start border"
              }`}
            >
              {!mine && (
                <span className="mb-0.5 block text-xs font-bold">{names[m.senderId] ?? "?"}</span>
              )}
              <span className="whitespace-pre-wrap">{m.body}</span>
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
          maxLength={COMMUNITY_MESSAGE_MAX}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          className="border-border bg-surface min-w-0 flex-1 rounded-xl border px-4 py-3 text-base"
        />
        <button
          disabled={pending || !text.trim()}
          className="bg-primary text-primary-ink rounded-xl px-5 py-3 font-semibold disabled:opacity-50"
        >
          {t("send")}
        </button>
      </form>
    </div>
  );
}
