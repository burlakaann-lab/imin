"use client";

import { useState, type ReactNode } from "react";

export type CommunityTab = { key: string; label: ReactNode; panel: ReactNode };

/** Кнопки під заголовком: на кожну відкривається своя панель, чат лишається на екрані. */
export function CommunityTabs({ tabs }: { tabs: CommunityTab[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const current = tabs.find((t) => t.key === open);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-1.5 overflow-x-auto">
        {tabs.map((tab) => {
          const active = tab.key === open;
          return (
            <button
              key={tab.key}
              type="button"
              aria-expanded={active}
              aria-controls={`panel-${tab.key}`}
              onClick={() => setOpen(active ? null : tab.key)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? "border-primary bg-primary text-primary-ink"
                  : "border-border bg-surface text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {current && (
        <section
          id={`panel-${current.key}`}
          className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4"
        >
          {current.panel}
        </section>
      )}
    </div>
  );
}
