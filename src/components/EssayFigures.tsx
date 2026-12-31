import type { Slide } from "./ProjectStage";
import EssaySidenotes from "./EssaySidenotes";

/**
 * The right-hand column of a written piece: all its pictures, whole and
 * captioned, in order, and below them the notes. The writing holds the middle
 * of the page, so the pictures stay beside it rather than breaking it up.
 */
export default function EssayFigures({ slides, notes = [] }: { slides: Slide[]; notes?: string[] }) {
  const shown = slides.filter((slide) => slide.image?.url && slide.image.mimeType?.startsWith("image/"));

  return (
    <aside className="cell essay-aside">
      {shown.map((slide, i) => (
        <figure key={i} className="essay-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.image!.url!} alt={slide.image?.alt ?? ""} className="essay-figure-img" loading="lazy" />
          {slide.caption?.trim() && <figcaption>{slide.caption.trim()}</figcaption>}
        </figure>
      ))}

      {notes.length > 0 && <EssaySidenotes notes={notes} />}
    </aside>
  );
}
