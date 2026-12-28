import Link from "next/link";
import type React from "react";
import type { Media } from "@/payload-types";
import { columnLayout, type Project } from "@/lib/projects";
import { href, kind, localize, type Lang } from "@/lib/i18n";
import { secondPicture } from "./IndexGrid";
import IndexCursor from "./IndexCursor";

/**
 * The desktop index as four free columns under the masthead's four cells:
 * every picture whole, at its own proportions, with nothing written beside it.
 * The name, the year and the line travel with the pointer instead
 * (IndexCursor), and the second picture comes up under it. The phone keeps its
 * own stack (IndexGrid); each layout is hidden where the other is shown.
 */
export default function IndexColumns({ projects, lang = "sl" }: { projects: Project[]; lang?: Lang }) {
  const columns = columnLayout(projects.map((p) => localize(p, lang)));

  return (
    <div className="index-cols">
      {/* Lines between the columns only when asked for, to compare: ?crte */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "try{if(/[?&]crte\\b/.test(location.search))document.documentElement.classList.add('with-rules')}catch(e){}",
        }}
      />
      <IndexCursor />
      {columns.map((column, c) => (
        <div key={c} className="col" style={{ "--c": c } as React.CSSProperties}>
          {column.map((p) => (
            <Item key={p.slug} p={p} lang={lang} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Item({ p, lang }: { p: Project; lang: Lang }) {
  const doc = typeof p.heroImage === "object" ? (p.heroImage as Media | null) : null;
  const hero = doc?.url && doc.mimeType?.startsWith("image/") ? doc : null;
  const second = hero ? secondPicture(p, hero) : null;
  const quote = p.quote?.trim();

  return (
    <Link
      href={href(lang, `/projects/${p.slug}`)}
      className={hero ? "col-item" : "col-item is-text"}
      aria-label={`${p.title}, ${p.year}`}
      data-title={p.title}
      data-meta={[p.category ? kind(lang, p.category) : null, p.year].filter(Boolean).join(", ")}
      data-quote={hero && quote ? `\u00bb${quote}\u00ab` : undefined}
    >
      {hero ? (
        <span className="col-frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hero.url!}
            alt={hero.alt}
            width={hero.width ?? undefined}
            height={hero.height ?? undefined}
            className={hero.showWhole ? "col-photo is-whole" : "col-photo"}
          />
          {second?.url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={second.url}
              alt=""
              loading="lazy"
              className={second.showWhole ? "col-alt is-whole" : "col-alt"}
              style={{ objectPosition: `${second.focalX ?? 50}% ${second.focalY ?? 50}%` }}
            />
          )}
        </span>
      ) : (
        <span className="col-frame col-type">
          <span className="col-type-text">{quote ? `\u00bb${quote}\u00ab` : p.title}</span>
        </span>
      )}
    </Link>
  );
}
