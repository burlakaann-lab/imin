import { APP_NAME } from "@/config/app";

/** Слово-знак у нижньому регістрі. Якщо назва починається з «i», крапка над нею — коло, що м'яко світиться. */
export function Wordmark({ className = "" }: { className?: string }) {
  const name = APP_NAME.toLowerCase();
  const base = `font-display text-2xl font-extrabold tracking-tight ${className}`;
  if (!name.startsWith("i")) {
    return <span className={base}>{name}</span>;
  }
  return (
    <span className={`${base} inline-flex items-baseline`} aria-label={APP_NAME}>
      <span aria-hidden className="relative inline-block">
        ı
        <span className="imin-dot bg-primary absolute -top-[0.02em] left-1/2 size-[0.24em] -translate-x-1/2 rounded-full" />
      </span>
      <span aria-hidden>{name.slice(1)}</span>
    </span>
  );
}
