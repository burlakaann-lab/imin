"use client";

import { useEffect, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "./browser";

const FAST_POLL_MS = 4000; // без Realtime (мок-режим, обрив зʼєднання)
const SAFETY_POLL_MS = 30000; // з Realtime лише як страховка

/**
 * Слухає нові рядки таблиці й просить оновитись. Саме повідомлення не береться з події:
 * після сигналу сторінка перечитує чат із сервера, тож права й порядок завжди правильні.
 * Якщо Realtime недоступний, повертається до опитування раз на 4 секунди.
 */
export function useRealtimeInserts(
  table: string,
  column: string,
  value: string,
  refresh: () => void | Promise<void>,
  options: { event?: "INSERT" | "*"; poll?: boolean } = {},
) {
  const { event = "INSERT", poll = true } = options;
  const [live, setLive] = useState(false);
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`${table}:${value}`)
      .on(
        "postgres_changes",
        { event, schema: "public", table, filter: `${column}=eq.${value}` },
        () => void latest.current(),
      )
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") void latest.current(); // наздогнати те, що прийшло до підключення
      });
    return () => {
      setLive(false);
      void supabase.removeChannel(channel);
    };
  }, [table, column, value, event]);

  useEffect(() => {
    if (!poll) return;
    const timer = setInterval(
      () => {
        if (!document.hidden) void latest.current();
      },
      live ? SAFETY_POLL_MS : FAST_POLL_MS,
    );
    return () => clearInterval(timer);
  }, [live, poll]);

  return live;
}
