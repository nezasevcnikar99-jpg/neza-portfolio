import Link from "next/link";
import type React from "react";
import type { Media } from "@/payload-types";
import type { Project } from "@/lib/projects";
import { href, kind, localize, type Lang } from "@/lib/i18n";
import BoardMotion from "./BoardMotion";
import { fit } from "@/lib/fit";

/** The filters at the foot, in each language. */
const GROUPS = {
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

const pad = (n: number) => String(n).padStart(2, "0");

const heroOf = (p: Project) => {
  const doc = typeof p.heroImage === "object" ? (p.heroImage as Media | null) : null;
  return doc?.url && doc.mimeType?.startsWith("image/") ? doc : null;
};

/** A landscape picture takes two cells, unless the admin says otherwise. */
const isWide = (p: Project, hero: Media | null) => {
  if (!hero) return false;
  if (p.gridSize === "2x1") return true;
  if (p.gridSize === "1x1") return false;
  return Boolean(hero.width && hero.height && hero.width / hero.height >= 1.25);
};

/**
 * The index on a desktop, in two views that a pair of small icons switch
 * between. The grid: square cells, two to five across with the width of the
 * window, drawn with short rules and a cross at every corner; pictures in
 * black and white that turn to colour under the pointer, with the name under
 * them. The strip: one piece large in the middle, the others small and grey
 * either side, moved sideways. The filters sit at the bottom right in both.
 * On a phone only the strip.
 */
export default function IndexBoard({ projects, lang = "sl" }: { projects: Project[]; lang?: Lang }) {
  // Newest year first; within a year the admin's order, as everywhere else.
  const ordered = projects.map((p) => localize(p, lang)).sort((a, b) => b.year - a.year);

  return (
    <div className="bd" data-view="grid">
      <div className="bd-gridwrap">
        <div className="bd-grid">
          {ordered.map((p, i) => (
            <Cell key={p.slug} p={p} i={i} lang={lang} />
          ))}
        </div>
      </div>

      <div className="bd-stage" aria-roledescription={lang === "en" ? "strip" : "trak"}>
        {ordered.map((p, i) => (
          <StripItem key={p.slug} p={p} i={i} lang={lang} />
        ))}
        <span className="bd-marks" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <p className="bd-scap" aria-live="polite" />
        {/* Beside the middle the pointer says which way a click goes. */}
        <span
          className="ps-cursor"
          aria-hidden="true"
          data-back={lang === "en" ? "← back" : "← nazaj"}
          data-next={lang === "en" ? "next →" : "naprej →"}
        />
      </div>

      <div className="bd-foot">
        <div className="bd-views" role="group" aria-label={lang === "en" ? "View" : "Pogled"}>
          <button type="button" data-v="strip" aria-label={lang === "en" ? "Strip" : "Trak"} aria-pressed={false}>
            <svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
              <rect x="0" y="4" width="3" height="6" />
              <rect x="4.5" y="2" width="5" height="10" />
              <rect x="11" y="4" width="3" height="6" />
            </svg>
          </button>
          <button type="button" data-v="grid" className="is-on" aria-label={lang === "en" ? "Grid" : "Mreža"} aria-pressed>
            <svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
              <rect x="0" y="0" width="6" height="6" />
              <rect x="8" y="0" width="6" height="6" />
              <rect x="0" y="8" width="6" height="6" />
              <rect x="8" y="8" width="6" height="6" />
            </svg>
          </button>
        </div>
        <span className="bd-line" aria-hidden="true">
          <i />
        </span>
        <div className="bd-filters" role="group" aria-label={lang === "en" ? "Filter by kind" : "Filtriraj po vrsti"}>
          {GROUPS[lang].map(([key, label], i) => (
            <button key={key} type="button" data-g={key} data-label={label} className={i === 0 ? "is-on" : undefined} aria-pressed={i === 0}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <BoardMotion />
    </div>
  );
}

function Face({ p, hero, eager }: { p: Project; hero: Media | null; eager: boolean }) {
  if (!hero) {
    const quote = p.quote?.trim();
    return <span className="bd-tx">{quote ? `\u00bb${quote}\u00ab` : p.title}</span>;
  }
  const x = p.indexFocal?.x ?? hero.focalX ?? 50;
  const y = p.indexFocal?.y ?? hero.focalY ?? 50;
  const style = hero.showWhole ? undefined : { objectPosition: `${x}% ${y}%` };
  const cls = hero.showWhole ? " is-whole" : "";
  const loading = eager ? "eager" : "lazy";
  // Two cells wide at most in the grid, a third of the screen in the strip;
  // on a phone two thirds of it.
  const pic = fit(hero, "(max-width: 900px) 70vw, 40vw");
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...pic} alt="" className={`is-bw${cls}`} style={style} loading={loading} decoding="async" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...pic} alt={hero.alt || p.title} className={`is-col${cls}`} style={style} loading={loading} decoding="async" draggable={false} />
    </>
  );
}

function Cell({ p, i, lang }: { p: Project; i: number; lang: Lang }) {
  const hero = heroOf(p);
  return (
    <Link
      href={href(lang, `/projects/${p.slug}`)}
      transitionTypes={["nav-forward"]}
      className={isWide(p, hero) ? "bd-cell is-wide" : "bd-cell"}
      data-g={groupOf(p.category)}
      style={{ "--o": i } as React.CSSProperties}
    >
      <i className="bd-e is-t" />
      <i className="bd-e is-b" />
      <i className="bd-e is-l" />
      <i className="bd-e is-r" />
      <span className={hero ? "bd-pic" : "bd-pic is-text"}>
        <Face p={p} hero={hero} eager={i < 10} />
      </span>
      <span className="bd-cap">
        <span className="bd-g">{pad(i + 1)}</span>
        <span className="bd-t">{p.title}</span>
        <span className="bd-g">{kind(lang, p.category)}</span>
      </span>
      <i className="bd-k is-a" />
      <i className="bd-k is-b" />
      <i className="bd-k is-c" />
      <i className="bd-k is-d" />
    </Link>
  );
}

function StripItem({ p, i, lang }: { p: Project; i: number; lang: Lang }) {
  const hero = heroOf(p);
  return (
    <Link
      href={href(lang, `/projects/${p.slug}`)}
      transitionTypes={["nav-forward"]}
      className={hero ? "bd-it" : "bd-it is-text"}
      data-g={groupOf(p.category)}
      data-n={pad(i + 1)}
      data-t={p.title}
      data-k={kind(lang, p.category)}
      data-y={p.year}
      draggable={false}
    >
      <Face p={p} hero={hero} eager={false} />
    </Link>
  );
}
