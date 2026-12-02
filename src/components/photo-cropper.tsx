"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

const VIEW = 288;
const OUT = 800;
const MAX_ZOOM = 4;

type Point = { x: number; y: number };

/**
 * Вікно «обрізати фото»: людина тягне фото пальцем у кружечку й збільшує його повзунком,
 * щипком чи колесом миші. Результат: квадратне JPEG-фото 800×800 тільки з обраною частиною.
 */
export function PhotoCropper({
  file,
  onDone,
  onCancel,
  onInvalid,
}: {
  file: File;
  onDone: (cropped: File) => void;
  onCancel: () => void;
  onInvalid: () => void;
}) {
  const t = useTranslations("cropper");
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ dist: number; zoom: number } | null>(null);
  const invalid = useRef(onInvalid);
  useEffect(() => {
    invalid.current = onInvalid;
  });

  useEffect(() => {
    let cancelled = false;
    const objectUrl = URL.createObjectURL(file);
    createImageBitmap(file, { imageOrientation: "from-image" })
      .then((b) => {
        if (cancelled) return b.close();
        setBitmap(b);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) invalid.current();
      });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  useEffect(() => () => bitmap?.close(), [bitmap]);

  const base = bitmap ? VIEW / Math.min(bitmap.width, bitmap.height) : 1;
  const scale = base * zoom;

  /** Фото завжди закриває весь кружечок, порожніх країв не лишається. */
  function clamp(p: Point, z: number): Point {
    if (!bitmap) return p;
    const s = base * z;
    const maxX = Math.max(0, (bitmap.width * s - VIEW) / 2);
    const maxY = Math.max(0, (bitmap.height * s - VIEW) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, p.x)), y: Math.min(maxY, Math.max(-maxY, p.y)) };
  }

  function changeZoom(next: number) {
    const z = Math.min(MAX_ZOOM, Math.max(1, next));
    setZoom(z);
    setOffset((o) => clamp(o, z));
  }

  function pinchDistance() {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function onPointerDown(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current = pointers.current.size === 2 ? { dist: pinchDistance(), zoom } : null;
  }

  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    if (pointers.current.size === 2 && gesture.current) {
      changeZoom((gesture.current.zoom * pinchDistance()) / gesture.current.dist);
    } else if (pointers.current.size === 1) {
      setOffset((o) => clamp({ x: o.x + next.x - prev.x, y: o.y + next.y - prev.y }, zoom));
    }
  }

  function onPointerEnd(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    gesture.current = null;
  }

  async function save() {
    if (!bitmap) return;
    setSaving(true);
    const size = VIEW / scale;
    const canvas = document.createElement("canvas");
    canvas.width = OUT;
    canvas.height = OUT;
    const ctx = canvas.getContext("2d");
    if (!ctx) return onInvalid();
    ctx.drawImage(
      bitmap,
      bitmap.width / 2 - offset.x / scale - size / 2,
      bitmap.height / 2 - offset.y / scale - size / 2,
      size,
      size,
      0,
      0,
      OUT,
      OUT,
    );
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88),
    );
    if (!blob) return onInvalid();
    onDone(new File([blob], "photo.jpg", { type: "image/jpeg" }));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("title")}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="bg-bg flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl p-5">
        <h2 className="font-display text-lg font-bold">{t("title")}</h2>
        <p className="text-muted text-center text-sm">{t("hint")}</p>
        <div
          data-testid="crop-area"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onWheel={(e) => changeZoom(zoom - e.deltaY / 400)}
          style={{ width: VIEW, height: VIEW, touchAction: "none" }}
          className="bg-surface relative cursor-grab overflow-hidden rounded-full select-none"
        >
          {bitmap && url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt=""
              draggable={false}
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: bitmap.width * scale,
                height: bitmap.height * scale,
                maxWidth: "none",
                transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px)`,
              }}
            />
          )}
        </div>
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          aria-label={t("zoom")}
          onChange={(e) => changeZoom(Number(e.target.value))}
          className="accent-primary w-full"
        />
        <div className="flex w-full gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="border-border flex-1 rounded-xl border px-4 py-3 font-semibold"
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            disabled={!bitmap || saving}
            onClick={save}
            className="bg-primary text-primary-ink flex-1 rounded-xl px-4 py-3 font-semibold disabled:opacity-50"
          >
            {t("save")}
          </button>
        </div>
      </div>
    </div>
  );
}
