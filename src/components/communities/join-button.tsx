"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { joinCommunityAction } from "@/lib/communities/actions";

export function JoinButton({ communityId }: { communityId: string }) {
  const t = useTranslations("communities");
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await joinCommunityAction(communityId);
            setError(!r.ok);
          })
        }
        className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
      >
        {t("join")}
      </button>
      {error && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
          {t("notVerified")}{" "}
          <Link href="/verification" className="font-semibold underline">
            {t("verifyCta")}
          </Link>
        </p>
      )}
    </div>
  );
}
