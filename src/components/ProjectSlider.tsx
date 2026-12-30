import type { Slide } from "./ProjectGallery";
import StripMotion from "./StripMotion";
import type { Lang } from "@/lib/i18n";

/**
 * A project on a phone: its pictures one at a time, each whole on white with
 * its caption under it, swiped sideways; the next one shows at the edge. Under them the count and a line that
 * shows how far along you are. The writing follows below, as on the page.
 * Every picture is here, the gallery's too, so nothing is behind a button.
 */
export default function ProjectSlider({
  slides,
  title,
  kindLabel,
  lang = "sl",
}: {
  slides: Slide[];
  title: string;
  kindLabel: string;
  lang?: Lang;
}) {
  const pictures = slides.filter((s) => s.image?.url && s.image.mimeType?.startsWith("image/"));
  if (pictures.length === 0) return null;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="strip-wrap project-strip">
      <div className="strip">
        {pictures.map((s, i) => (
          <figure key={i} className="slide">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image!.url!} alt={s.image!.alt || title} loading={i < 2 ? "eager" : "lazy"} />
            <figcaption>{s.caption ?? ""}</figcaption>
          </figure>
        ))}
      </div>
      <div className="slide-bar">
        <span className="strip-count">
          {pad(1)} / {pad(pictures.length)}
        </span>
        <span className="strip-progress" aria-hidden="true">
          <i />
        </span>
        <span className="slide-kind">{kindLabel}</span>
      </div>
      {/* Said once, until the first swipe; the next picture at the edge says the rest. */}
      {pictures.length > 1 && (
        <p className="slide-hint" aria-hidden="true">
          {lang === "en" ? "swipe for more pictures ←→" : "povleci za več slik ←→"}
        </p>
      )}
      <StripMotion />
    </div>
  );
}
