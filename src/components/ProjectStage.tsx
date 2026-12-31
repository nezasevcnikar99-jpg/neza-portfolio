import type { Media } from "@/payload-types";
import StageMotion from "./StageMotion";
import type { Lang } from "@/lib/i18n";
import { fit } from "@/lib/fit";

/** One of a project's pictures, with its caption. */
export type Slide = {
  image: Media | null;
  caption?: string | null;
};

/** Across a phone; a little over half of a desktop. */
const SIZES = "(max-width: 900px) 100vw, 60vw";

/**
 * A project on a desktop: its pictures as a strip, one large in the middle
 * and the ones before and after small and grey at the sides, moved with the
 * pointer (left half back, right half on), the arrow keys or a sideways swipe.
 * Under it the picture's caption and a way down to the writing; at the bottom
 * a line that shows how far along you are and the count.
 */
export default function ProjectStage({ slides, title, lang = "sl" }: { slides: Slide[]; title: string; lang?: Lang }) {
  const pictures = slides.filter((s) => s.image?.url && s.image.mimeType?.startsWith("image/"));
  if (pictures.length === 0) return null;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section className="ps" aria-label={lang === "en" ? "Pictures" : "Slike"}>
      {pictures.map((s, i) => (
        <figure key={i} className="ps-it" data-cap={s.caption ?? ""}>
          {/* All load at once (they are small now), so none is still arriving
              as the strip brings it in. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...fit(s.image!, SIZES)} alt="" className="is-bw" loading="eager" decoding="async" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            {...fit(s.image!, SIZES)}
            alt={s.image!.alt || title}
            className="is-col"
            loading="eager"
            decoding="async"
            draggable={false}
          />
        </figure>
      ))}

      {pictures.length > 1 && (
        <div className="ps-hot" aria-hidden="true">
          <span data-d="-1" data-label={lang === "en" ? "← back" : "← nazaj"} />
          <span data-d="1" data-label={lang === "en" ? "next →" : "naprej →"} />
        </div>
      )}

      <div className="ps-under">
        <span className="ps-cap" aria-live="polite">
          {pictures[0].caption ?? ""}
        </span>
      </div>
      {/* Just above the line at the bottom, the way down to the writing. */}
      <a href="#opis" className="ps-down">
        {lang === "en" ? "about the project" : "opis projekta"} <b aria-hidden="true">↓</b>
      </a>

      <div className="ps-foot">
        <span />
        <span className="ps-line" aria-hidden="true">
          <i style={{ width: `${100 / pictures.length}%` }} />
        </span>
        <span className="ps-count">
          {pad(1)} / {pad(pictures.length)}
        </span>
      </div>

      <span className="ps-cursor" aria-hidden="true" />
      <StageMotion />
    </section>
  );
}
