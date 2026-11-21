export const inputClass =
  "border-border bg-surface text-ink placeholder:text-muted w-full rounded-xl border px-4 py-3 text-base";
export const primaryButtonClass =
  "bg-primary text-primary-ink w-full rounded-xl px-5 py-3 text-base font-semibold transition-transform active:scale-[0.98] disabled:opacity-60";

export function FormMessage({ kind, text }: { kind: "error" | "notice"; text: string }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-xl px-4 py-3 text-sm font-medium ${
        kind === "error" ? "bg-amber text-amber-ink" : "bg-mint text-mint-ink"
      }`}
    >
      {text}
    </p>
  );
}
