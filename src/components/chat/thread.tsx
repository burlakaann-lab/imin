"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  CalendarDays,
  CalendarPlus,
  CornerUpLeft,
  ImagePlus,
  BarChart3,
  MapPin,
  SendHorizontal,
  Smile,
  X,
} from "lucide-react";
import {
  INTRO_PREFIX,
  MESSAGE_MAX,
  POLL_MAX_OPTIONS,
  POLL_OPTION_MAX,
  POLL_QUESTION_MAX,
  previewOf,
  readers,
  REACTIONS,
} from "@/lib/chat/rules";
import type { ThreadMessage, ThreadResult, ThreadSnapshot } from "@/lib/chat/types";
import { splitEventLink, withEventLink } from "@/lib/chat/event-link";
import { ACTIVITY_EMOJI } from "@/config/emoji";
import { compressImage } from "@/lib/chat/compress-image";
import { useRealtimeInserts } from "@/lib/supabase/use-realtime-inserts";

const EMOJIS = [
  "😀",
  "😂",
  "🥹",
  "😍",
  "😎",
  "🤗",
  "🤔",
  "😅",
  "🙃",
  "😉",
  "🥳",
  "😴",
  "👍",
  "👎",
  "👏",
  "🙌",
  "🙏",
  "💪",
  "👋",
  "🤝",
  "❤️",
  "🔥",
  "✨",
  "🎉",
  "☕",
  "🍕",
  "🍻",
  "🎾",
  "⚽",
  "🏃",
  "🎲",
  "🎶",
  "📷",
  "🌞",
  "🌧️",
  "✅",
];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export type ThreadLabels = { placeholder: string; send: string; empty: string; failed: string };

export type ThreadProps = {
  meId: string;
  names: Record<string, string>;
  /** id людини → id її першого фото, для мініатюри біля імені в груповому чаті. */
  photos?: Record<string, string>;
  /** Усі учасники чату, щоб показати, хто прочитав. */
  participantIds: string[];
  initial: ThreadSnapshot;
  labels: ThreadLabels;
  imageUrl: (messageId: string) => string;
  fetchThread: () => Promise<ThreadResult>;
  send: (formData: FormData) => Promise<ThreadResult>;
  vote: (messageId: string, option: number) => Promise<ThreadResult>;
  react: (messageId: string, emoji: string) => Promise<ThreadResult>;
  markRead: () => Promise<void>;
  realtime: { messagesTable: string; messagesColumn: string; scopeId: string };
  /** Події, якими можна поділитися в чаті. Без них кнопки нема. */
  shareEvents?: { id: string; title: string; whenLabel: string }[];
  /** Додатковий вміст під чужим повідомленням, наприклад скарга. */
  extra?: (message: ThreadMessage) => ReactNode;
};

const same = (a: ThreadSnapshot, b: ThreadSnapshot) => JSON.stringify(a) === JSON.stringify(b);

export function Thread(props: ThreadProps) {
  const { meId, names, participantIds, labels, imageUrl } = props;
  const t = useTranslations("thread");
  const [snap, setSnap] = useState(props.initial);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<ThreadMessage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [reactingTo, setReactingTo] = useState<string | null>(null);
  const [pollOpen, setPollOpen] = useState(false);
  const [eventPickerOpen, setEventPickerOpen] = useState(false);
  const [attachedEvent, setAttachedEvent] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const listRef = useRef<HTMLUListElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Чат тягнеться від свого місця на сторінці до самого низу екрана (на телефоні до нижньої панелі).
  useLayoutEffect(() => {
    const fit = () => {
      const el = rootRef.current;
      if (!el) return;
      const nav = document.querySelector<HTMLElement>("nav.fixed");
      const navTop =
        nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect().top : 0;
      const bottom = navTop > 0 ? navTop - 8 : window.innerHeight - 8;
      // Місце чату на сторінці без урахування прокрутки: так висота не стрибає, поки гортаєш.
      const top = el.getBoundingClientRect().top + window.scrollY;
      el.style.height = `${Math.max(bottom - top, 384)}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(document.body);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);
  const fileInput = useRef<HTMLInputElement>(null);
  const textInput = useRef<HTMLTextAreaElement>(null);

  const apply = (result: ThreadResult) => {
    if (result.ok) setSnap((prev) => (same(prev, result) ? prev : result));
    return result.ok;
  };
  const refresh = async () => void apply(await props.fetchThread());
  const { messagesTable, messagesColumn, scopeId } = props.realtime;
  // Нові повідомлення й статуси прочитання приходять через Realtime, а без нього опитуванням.
  useRealtimeInserts(messagesTable, messagesColumn, scopeId, refresh);
  useRealtimeInserts("chat_reads", "scope_id", scopeId, refresh, { event: "*", poll: false });

  const last = snap.messages.at(-1)?.id;
  // Гортаємо лише сам список: scrollIntoView тягне за собою всю сторінку, і поле вводу пірнає під нижнє меню.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [last]);

  // Позначаємо чат прочитаним, коли його справді видно.
  const { markRead } = props;
  useEffect(() => {
    const mark = () => {
      if (!document.hidden) void markRead();
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    return () => document.removeEventListener("visibilitychange", mark);
  }, [markRead, last]);

  const byId = useMemo(() => new Map(snap.messages.map((m) => [m.id, m])), [snap.messages]);
  const pollOptions = options.map((o) => o.trim()).filter(Boolean);
  const pollReady = pollOpen && question.trim().length >= 3 && pollOptions.length >= 2;
  const canSend = pollOpen ? pollReady : Boolean(text.trim() || file || attachedEvent);

  // Поле росте разом з текстом, щоб довге повідомлення було видно цілим.
  useEffect(() => {
    const el = textInput.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  function planMeetup() {
    setQuestion(t("planQuestion"));
    setOptions([...t.raw("planOptions")] as string[]);
    setPollOpen(true);
    setEmojiOpen(false);
  }

  async function pickFile(picked: File | null) {
    setError(null);
    const f = picked ? await compressImage(picked) : null;
    if (f && f.size > MAX_IMAGE_BYTES) {
      setError(t("tooBig"));
      return;
    }
    setFile(f);
  }

  function send() {
    if (!canSend) return;
    setError(null);
    const form = new FormData();
    if (pollOpen)
      form.set("poll", JSON.stringify({ question: question.trim(), options: pollOptions }));
    else {
      form.set("body", attachedEvent ? withEventLink(text, attachedEvent) : text.trim());
      if (file) form.set("image", file);
    }
    if (replyTo) form.set("replyTo", replyTo.id);
    start(async () => {
      let sent = false;
      try {
        sent = apply(await props.send(form));
      } catch {
        sent = false;
      }
      if (sent) {
        setText("");
        setFile(null);
        setReplyTo(null);
        setPollOpen(false);
        setAttachedEvent(null);
        setEventPickerOpen(false);
        setQuestion("");
        setOptions(["", ""]);
        setEmojiOpen(false);
        if (fileInput.current) fileInput.current.value = "";
      } else setError(labels.failed);
    });
  }

  function castVote(messageId: string, option: number) {
    start(async () => {
      try {
        apply(await props.vote(messageId, option));
      } catch {
        setError(labels.failed);
      }
    });
  }

  function react(messageId: string, emoji: string) {
    setReactingTo(null);
    start(async () => {
      try {
        apply(await props.react(messageId, emoji));
      } catch {
        setError(labels.failed);
      }
    });
  }

  function status(m: ThreadMessage) {
    const who = readers(snap, m, participantIds);
    const others = participantIds.filter((id) => id !== m.senderId).length;
    if (who.length === 0) return t("delivered");
    if (others <= 1 || who.length === others) return t("readAll");
    const shown = who.slice(0, 3).map((id) => names[id] ?? "?");
    return t("readBy", {
      names: shown.join(", ") + (who.length > 3 ? ` +${who.length - 3}` : ""),
    });
  }

  return (
    <div
      ref={rootRef}
      className="flex h-[calc(100dvh-15.5rem)] min-h-96 flex-col gap-3 md:h-[calc(100dvh-12rem)]"
    >
      <ul
        ref={listRef}
        className="flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto pr-1"
        aria-live="polite"
      >
        {snap.messages.length === 0 && (
          <li className="text-muted py-8 text-center text-sm">{labels.empty}</li>
        )}
        {snap.messages.map((m) => {
          const mine = m.senderId === meId;
          const quoted = m.replyTo ? byId.get(m.replyTo) : null;
          const votes = snap.votes[m.id] ?? {};
          const total = Object.keys(votes).length;
          const intro = m.id.startsWith(INTRO_PREFIX);
          return (
            <li
              key={m.id}
              className={`flex max-w-[88%] flex-col gap-1 ${mine ? "self-end" : "self-start"}`}
            >
              <div
                className={`rounded-2xl px-4 py-2 text-sm ${
                  mine ? "bg-primary text-primary-ink" : "bg-surface border-border border"
                }`}
              >
                {!mine && participantIds.length > 2 && (
                  <span className="mb-0.5 flex items-center gap-1.5 text-xs font-bold">
                    <SenderThumb
                      name={names[m.senderId] ?? "?"}
                      photoId={props.photos?.[m.senderId]}
                    />
                    {names[m.senderId] ?? "?"}
                  </span>
                )}
                {m.replyTo && (
                  <p
                    className={`mb-1.5 rounded-lg border-l-4 px-2 py-1 text-xs ${
                      mine ? "border-white/60 bg-white/15" : "border-primary bg-bg"
                    }`}
                  >
                    {quoted ? (
                      <>
                        <span className="block font-bold">{names[quoted.senderId] ?? "?"}</span>
                        <span className="line-clamp-2">{previewOf(quoted)}</span>
                      </>
                    ) : (
                      <span className="italic">{t("replyGone")}</span>
                    )}
                  </p>
                )}
                {m.imageType && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl(m.id)}
                    alt={t("photoAlt")}
                    loading="lazy"
                    className="mb-1 max-h-48 w-auto max-w-full rounded-xl object-cover"
                  />
                )}
                {m.poll ? (
                  <div className="flex flex-col gap-2" role="group" aria-label={m.poll.question}>
                    <span className="font-bold">📊 {m.poll.question}</span>
                    {m.poll.options.map((option, i) => {
                      const count = Object.values(votes).filter((v) => v === i).length;
                      const pct = total ? Math.round((count / total) * 100) : 0;
                      const chosen = votes[meId] === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          disabled={pending}
                          aria-pressed={chosen}
                          onClick={() => castVote(m.id, i)}
                          className={`relative overflow-hidden rounded-xl border px-3 py-2 text-left ${
                            mine ? "border-white/50" : "border-border"
                          } ${chosen ? "font-bold" : ""}`}
                        >
                          <span
                            aria-hidden
                            className={`absolute inset-y-0 left-0 ${mine ? "bg-white/25" : "bg-primary/15"}`}
                            style={{ width: `${pct}%` }}
                          />
                          <span className="relative flex justify-between gap-3">
                            <span>
                              {chosen ? "✓ " : ""}
                              {option}
                            </span>
                            <span>{count}</span>
                          </span>
                        </button>
                      );
                    })}
                    <span className="text-xs opacity-80">{t("votes", { count: total })}</span>
                  </div>
                ) : (
                  <MessageBody
                    body={m.body}
                    preview={snap.events}
                    mine={mine}
                    openLabel={t("openEvent")}
                  />
                )}
              </div>
              {Object.keys(snap.reactions[m.id] ?? {}).length > 0 && (
                <div className={`flex flex-wrap gap-1 ${mine ? "justify-end" : ""}`}>
                  {Object.entries(snap.reactions[m.id]).map(([emoji, users]) => {
                    const on = users.includes(meId);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        aria-pressed={on}
                        aria-label={t("reactionLabel", { emoji, count: users.length })}
                        onClick={() => react(m.id, emoji)}
                        className={`rounded-full border px-2 py-0.5 text-xs ${
                          on ? "border-primary bg-primary/15 font-bold" : "border-border bg-surface"
                        }`}
                      >
                        {emoji} {users.length}
                      </button>
                    );
                  })}
                </div>
              )}
              {reactingTo === m.id && (
                <div
                  className={`bg-surface border-border flex gap-1 rounded-full border px-2 py-1 ${mine ? "self-end" : "self-start"}`}
                  role="group"
                  aria-label={t("react")}
                >
                  {REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => react(m.id, emoji)}
                      className="rounded-full p-1 text-lg hover:bg-black/5"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${mine ? "justify-end" : ""}`}
              >
                {!intro && (
                  <>
                    <button
                      type="button"
                      aria-expanded={reactingTo === m.id}
                      onClick={() => setReactingTo(reactingTo === m.id ? null : m.id)}
                      className="text-muted inline-flex items-center gap-1 font-medium"
                    >
                      <Smile className="size-3.5" aria-hidden />
                      {t("react")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(m);
                        textInput.current?.focus();
                      }}
                      className="text-muted inline-flex items-center gap-1 font-medium"
                    >
                      <CornerUpLeft className="size-3.5" aria-hidden />
                      {t("reply")}
                    </button>
                  </>
                )}
                {mine && <span className="text-muted">{status(m)}</span>}
                {!mine && props.extra?.(m)}
              </div>
            </li>
          );
        })}
      </ul>

      {error && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-3 py-2 text-sm">
          {error}
        </p>
      )}

      {replyTo && (
        <div className="bg-surface border-border flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs">
          <p className="min-w-0">
            <span className="block font-bold">
              {t("replyingTo", { name: names[replyTo.senderId] ?? "?" })}
            </span>
            <span className="text-muted line-clamp-1">{previewOf(replyTo)}</span>
          </p>
          <button type="button" onClick={() => setReplyTo(null)} aria-label={t("cancel")}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      {pollOpen && (
        <div className="bg-surface border-border flex flex-col gap-2 rounded-xl border p-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            {t("pollQuestion")}
            <input
              value={question}
              maxLength={POLL_QUESTION_MAX}
              onChange={(e) => setQuestion(e.target.value)}
              className="border-border bg-bg rounded-lg border px-3 py-2 text-base font-normal"
            />
          </label>
          {options.map((o, i) => (
            <input
              key={i}
              value={o}
              maxLength={POLL_OPTION_MAX}
              onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
              aria-label={t("pollOption", { n: i + 1 })}
              placeholder={t("pollOption", { n: i + 1 })}
              className="border-border bg-bg rounded-lg border px-3 py-2 text-base"
            />
          ))}
          <div className="flex items-center justify-between gap-2">
            {options.length < POLL_MAX_OPTIONS ? (
              <button
                type="button"
                onClick={() => setOptions([...options, ""])}
                className="text-primary text-sm font-semibold"
              >
                {t("addOption")}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => setPollOpen(false)}
              className="text-muted text-sm font-semibold"
            >
              {t("cancel")}
            </button>
          </div>
        </div>
      )}

      {emojiOpen && (
        <div
          className="bg-surface border-border grid grid-cols-12 gap-1 rounded-xl border p-2"
          role="group"
          aria-label={t("emoji")}
        >
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => {
                setText((v) => v + e);
                textInput.current?.focus();
              }}
              className="rounded-lg p-1 text-xl hover:bg-black/5"
            >
              {e}
            </button>
          ))}
        </div>
      )}

      {eventPickerOpen && (
        <div
          className="bg-surface border-border flex flex-col gap-1 rounded-xl border p-2"
          role="group"
          aria-label={t("shareEvent")}
        >
          {(props.shareEvents ?? []).length === 0 && (
            <p className="text-muted px-2 py-1 text-sm">{t("shareEventEmpty")}</p>
          )}
          {(props.shareEvents ?? []).map((e) => (
            <button
              key={e.id}
              type="button"
              onClick={() => {
                setAttachedEvent(e.id);
                setEventPickerOpen(false);
                textInput.current?.focus();
              }}
              className="hover:bg-bg rounded-lg px-2 py-1.5 text-left text-sm"
            >
              <span className="block font-semibold">{e.title}</span>
              <span className="text-muted block text-xs">{e.whenLabel}</span>
            </button>
          ))}
        </div>
      )}

      {attachedEvent && (
        <p className="bg-surface border-border flex items-center justify-between rounded-xl border px-3 py-2 text-xs">
          <span className="truncate">
            📅 {(props.shareEvents ?? []).find((e) => e.id === attachedEvent)?.title}
          </span>
          <button type="button" onClick={() => setAttachedEvent(null)} aria-label={t("cancel")}>
            <X className="size-4" aria-hidden />
          </button>
        </p>
      )}

      {file && (
        <p className="bg-surface border-border flex items-center justify-between rounded-xl border px-3 py-2 text-xs">
          <span className="truncate">📷 {file.name}</span>
          <button type="button" onClick={() => pickFile(null)} aria-label={t("cancel")}>
            <X className="size-4" aria-hidden />
          </button>
        </p>
      )}

      {!snap.messages.some((m) => !m.id.startsWith(INTRO_PREFIX)) && !text && !pollOpen && (
        <div className="flex flex-col gap-1.5">
          <span className="text-muted text-xs font-semibold">{t("icebreakers")}</span>
          <div className="flex flex-wrap gap-2">
            {(["ice1", "ice2", "ice3"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setText(t(key));
                  textInput.current?.focus();
                }}
                className="border-border bg-surface rounded-full border px-3 py-1.5 text-left text-sm"
              >
                {t(key)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Поле вводу липне над нижнім меню, щоб воно ніколи не ховалось під ним. */}
      <div className="bg-bg sticky bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] z-10 flex shrink-0 flex-col gap-3 pt-2 md:bottom-0">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={planMeetup}
            className="bg-accent-soft text-accent-ink inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold"
          >
            <CalendarPlus className="size-4" aria-hidden />
            {t("planMeetup")}
          </button>
          <Link
            href="/events/new"
            className="border-border inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold"
          >
            {t("createEvent")}
          </Link>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex items-end gap-1.5"
        >
          <button
            type="button"
            onClick={() => setEmojiOpen((v) => !v)}
            aria-label={t("emoji")}
            aria-pressed={emojiOpen}
            className="text-muted hover:text-primary rounded-full p-2"
          >
            <Smile className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            aria-label={t("photo")}
            className="text-muted hover:text-primary rounded-full p-2"
          >
            <ImagePlus className="size-5" aria-hidden />
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-label={t("photoFile")}
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => setPollOpen((v) => !v)}
            aria-label={t("poll")}
            aria-pressed={pollOpen}
            className="text-muted hover:text-primary rounded-full p-2"
          >
            <BarChart3 className="size-5" aria-hidden />
          </button>
          {props.shareEvents && (
            <button
              type="button"
              onClick={() => setEventPickerOpen((v) => !v)}
              aria-label={t("shareEvent")}
              aria-pressed={eventPickerOpen}
              className="text-muted hover:text-primary rounded-full p-2"
            >
              <CalendarDays className="size-5" aria-hidden />
            </button>
          )}
          <textarea
            ref={textInput}
            value={text}
            rows={1}
            maxLength={MESSAGE_MAX - 60}
            disabled={pollOpen}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter надсилає, Shift+Enter переносить рядок.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={labels.placeholder}
            aria-label={labels.placeholder}
            className="border-border bg-surface max-h-40 min-w-0 flex-1 resize-none rounded-xl border px-4 py-3 text-base disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={pending || !canSend}
            aria-label={labels.send}
            title={labels.send}
            className="bg-primary text-primary-ink flex size-11 shrink-0 items-center justify-center self-end rounded-full disabled:opacity-50"
          >
            <SendHorizontal className="size-5" aria-hidden />
          </button>
        </form>
      </div>
    </div>
  );
}

/** Текст повідомлення; якщо в кінці посилання на подію, під текстом стоїть картка події. */
function MessageBody({
  body,
  preview,
  mine,
  openLabel,
}: {
  body: string;
  preview: ThreadSnapshot["events"];
  mine: boolean;
  openLabel: string;
}) {
  const { text, eventId } = splitEventLink(body);
  const event = eventId ? preview?.[eventId] : undefined;
  return (
    <>
      {text && <span className="block whitespace-pre-wrap">{text}</span>}
      {eventId && (
        <Link
          href={`/events/${eventId}`}
          className={`mt-2 flex flex-col gap-1 rounded-xl border px-3 py-2 ${
            mine ? "border-white/50 bg-white/15" : "border-border bg-bg"
          }`}
        >
          <span className="font-bold">
            {event
              ? `${ACTIVITY_EMOJI[event.activity as keyof typeof ACTIVITY_EMOJI] ?? "📅"} ${event.title}`
              : `📅 ${openLabel}`}
          </span>
          {event && (
            <>
              <span className="flex items-center gap-1 text-xs">
                <CalendarDays className="size-3.5" aria-hidden />
                {event.whenLabel}
              </span>
              <span className="flex items-center gap-1 text-xs">
                <MapPin className="size-3.5" aria-hidden />
                {event.venueName}
              </span>
              <span className="text-xs font-semibold underline">{openLabel}</span>
            </>
          )}
        </Link>
      )}
    </>
  );
}

/** Маленьке коло з фото відправника біля імені; без фото перша літера. */
function SenderThumb({ name, photoId }: { name: string; photoId?: string }) {
  return photoId ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/photos/${photoId}`}
      alt=""
      loading="lazy"
      className="size-6 shrink-0 rounded-full object-cover"
    />
  ) : (
    <span
      aria-hidden
      className="bg-mint text-mint-ink flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold"
    >
      {name.slice(0, 1)}
    </span>
  );
}
