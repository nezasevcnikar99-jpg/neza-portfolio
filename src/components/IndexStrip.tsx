import Link from "next/link";
import type React from "react";
import type { Media } from "@/payload-types";
import type { Project } from "@/lib/projects";
import { href, kind, localize, type Lang } from "@/lib/i18n";
import StripMotion from "./StripMotion";

/** The filters under the strip, and which kinds of work each one gathers. */
export const GROUPS = {
  sl: [
    ["vse", "vse"],
    ["arh", "arhitektura"],
    ["esej", "eseji"],
    ["graf", "grafika"],
  ],
  en: [
    ["vse", "all"],
    ["arh", "architecture"],
    ["esej", "essays"],
    ["graf", "graphics"],
  ],
} as const;

const groupOf = (category?: string | null) =>
  category === "Esej" ? "esej" : category === "Grafično oblikovanje" ? "graf" : "arh";

/**
 * The phone's index: one strip that travels sideways. The piece in the middle
 * is in colour and full size; the one before and the one after stand smaller
 * and in black and white either side of it, so there is always somewhere to
 * go. Under it the name, the kind and the year; under the strip the filters
 * and a line that shows how far along you are. The desktop has its columns
 * (IndexColumns); each is hidden where the other is shown.
 */
export default function IndexStrip({ projects, lang = "sl" }: { projects: Project[]; lang?: Lang }) {
  // Newest year first; within a year the admin's order, as everywhere else.
  const ordered = projects.map((p) => localize(p, lang)).sort((a, b) => b.year - a.year);

  return (
    <div className="strip-wrap">
      <div className="strip" style={{ "--n": ordered.length } as React.CSSProperties}>
        {ordered.map((p, i) => (
          <Item key={p.slug} p={p} lang={lang} eager={i < 3} />
        ))}
      </div>
      <div className="strip-filters" role="group" aria-label={lang === "en" ? "Filter by kind" : "Filtriraj po vrsti"}>
        {GROUPS[lang].map(([key, label], i) => (
          <button key={key} type="button" data-g={key} className={i === 0 ? "is-on" : undefined} aria-pressed={i === 0}>
            {label}
          </button>
        ))}
      </div>
      <div className="strip-progress" aria-hidden="true">
        <i />
      </div>
      <StripMotion />
    </div>
  );
}

function Item({ p, lang, eager }: { p: Project; lang: Lang; eager: boolean }) {
  const doc = typeof p.heroImage === "object" ? (p.heroImage as Media | null) : null;
  const hero = doc?.url && doc.mimeType?.startsWith("image/") ? doc : null;
  const quote = p.quote?.trim();
  const x = p.indexFocal?.x ?? hero?.focalX ?? 50;
  const y = p.indexFocal?.y ?? hero?.focalY ?? 50;

  return (
    <Link href={href(lang, `/projects/${p.slug}`)} className={hero ? "strip-item" : "strip-item is-text"} data-g={groupOf(p.category)}>
      <span className="strip-frame">
        {hero ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={hero.url!}
            alt={hero.alt}
            loading={eager ? "eager" : "lazy"}
            className={hero.showWhole ? "is-whole" : undefined}
            style={hero.showWhole ? undefined : { objectPosition: `${x}% ${y}%` }}
          />
        ) : (
          <span className="strip-type">{quote ? `\u00bb${quote}\u00ab` : p.title}</span>
        )}
      </span>
      <span className="strip-caption">
        <span className="strip-title">{p.title}</span>
        <span className="strip-meta">
          {[kind(lang, p.category), p.year].filter(Boolean).join(", ")}
        </span>
      </span>
    </Link>
  );
}
