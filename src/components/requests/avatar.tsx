/** Круглий аватар зі світлиною людини або першою літерою імені. */
export function Avatar({ name, photoId }: { name: string; photoId: string | null }) {
  return photoId ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/photos/${photoId}`}
      alt=""
      loading="lazy"
      className="size-12 shrink-0 rounded-full object-cover"
    />
  ) : (
    <div
      aria-hidden
      className="bg-mint text-mint-ink font-display flex size-12 shrink-0 items-center justify-center rounded-full text-xl font-extrabold"
    >
      {name.slice(0, 1)}
    </div>
  );
}
