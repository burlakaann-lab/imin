"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { useTranslations } from "next-intl";
import { PhotoCropper } from "@/components/photo-cropper";
import { uploadPhotoAction } from "@/lib/profile/actions";

/** Для профілю без фото: кружок-заглушка, на який можна натиснути. */
export function AvatarUpload({ initial }: { initial: string }) {
  const t = useTranslations("me");
  const ot = useTranslations("onboarding");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File) {
    setPicked(null);
    startTransition(async () => {
      const form = new FormData();
      form.set("photo", file);
      const result = await uploadPhotoAction(form);
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => input.current?.click()}
        aria-label={t("addPhoto")}
        className="bg-mint text-mint-ink font-display relative flex size-20 shrink-0 items-center justify-center rounded-full text-3xl font-extrabold disabled:opacity-60"
      >
        {initial}
        <span className="bg-primary text-primary-ink absolute -right-1 -bottom-1 rounded-full p-1.5">
          <Camera className="size-4" aria-hidden />
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={t("addPhoto")}
        data-testid="avatar-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            setError(null);
            setPicked(file);
          }
          event.target.value = "";
        }}
      />
      {picked && (
        <PhotoCropper
          file={picked}
          onDone={upload}
          onCancel={() => setPicked(null)}
          onInvalid={() => {
            setPicked(null);
            setError("invalidImage");
          }}
        />
      )}
      {error && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-3 py-2 text-sm">
          {ot(`errors.${error}`)}
        </p>
      )}
    </div>
  );
}
