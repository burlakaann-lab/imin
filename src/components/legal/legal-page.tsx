import { getTranslations } from "next-intl/server";

/** Показувати позначку чернетки, доки юрист не перевірив тексти. Вимикається NEXT_PUBLIC_LEGAL_DRAFT=false. */
export const legalDraft = () => process.env.NEXT_PUBLIC_LEGAL_DRAFT !== "false";

type Section = { title: string; body: string };

export async function LegalPage({ doc }: { doc: "terms" | "privacy" | "cookies" }) {
  const t = await getTranslations("legal");
  const sections = t.raw(`${doc}.sections`) as Section[];
  return (
    <article className="flex flex-col gap-4">
      {legalDraft() && (
        <p
          role="note"
          className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm font-semibold"
          data-testid="legal-draft"
        >
          {t("draft")}
        </p>
      )}
      <h1 className="font-display text-3xl font-extrabold">{t(`${doc}.title`)}</h1>
      <p className="text-muted text-sm">{t("updated")}</p>
      {sections.map((s) => (
        <section key={s.title} className="flex flex-col gap-1">
          <h2 className="font-display text-lg font-bold">{s.title}</h2>
          <p>{s.body}</p>
        </section>
      ))}
    </article>
  );
}
