"use client";

import type { ReactNode } from "react";

export const fieldLabel = "text-sm font-semibold";
export const inputBase =
  "border-border bg-surface text-ink placeholder:text-muted w-full rounded-xl border px-4 py-3 text-base";

export function Chip({
  selected,
  onClick,
  children,
  disabled,
  emoji,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  emoji?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40 ${
        selected
          ? "border-primary bg-primary text-primary-ink"
          : "border-border bg-surface text-ink"
      }`}
    >
      {emoji && (
        <span aria-hidden className="mr-1.5">
          {emoji}
        </span>
      )}
      {children}
    </button>
  );
}

/** Вибір одного варіанта. Повторне натискання знімає вибір, якщо allowClear. */
export function SingleChoice<T extends string>({
  options,
  value,
  onChange,
  label,
  allowClear,
}: {
  options: readonly T[];
  value: T | null;
  onChange: (value: T | null) => void;
  label: (option: T) => string;
  allowClear?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Chip
          key={option}
          selected={value === option}
          onClick={() => onChange(value === option && allowClear ? null : option)}
        >
          {label(option)}
        </Chip>
      ))}
    </div>
  );
}

/** Вибір кількох варіантів із необовʼязковим максимумом. */
export function MultiChoice<T extends string>({
  options,
  value,
  onChange,
  label,
  max,
}: {
  options: readonly T[];
  value: T[];
  onChange: (value: T[]) => void;
  label: (option: T) => string;
  max?: number;
}) {
  const full = max !== undefined && value.length >= max;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value.includes(option);
        return (
          <Chip
            key={option}
            selected={selected}
            disabled={!selected && full}
            onClick={() =>
              onChange(selected ? value.filter((v) => v !== option) : [...value, option])
            }
          >
            {label(option)}
          </Chip>
        );
      })}
    </div>
  );
}

export function SliderRow({
  left,
  right,
  value,
  onChange,
}: {
  left: string;
  right: string;
  value: number | null;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value ?? 50}
        aria-label={`${left} – ${right}`}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerDown={() => value === null && onChange(50)}
        className="accent-primary w-full"
      />
      <div className="text-muted flex justify-between text-xs">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className={fieldLabel}>{title}</h3>
      {children}
    </div>
  );
}
