import Link from "next/link";
import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";
import { getArchiveGroups } from "@/lib/projects-data";
import { CATEGORIES } from "@/lib/categories";
import { href, kind, localize, T, type Lang } from "@/lib/i18n";

/**
 * Every project by year, with its kind of work beside the title. The kinds are
 * also a filter, as plain links, so it works without script and each filtered
 * list has its own address.
 */
export default async function ArchiveView({ vrsta, lang }: { vrsta?: string; lang: Lang }) {
  const t = T[lang];
  const base = href(lang, "/archive");
  const groups = (await getArchiveGroups()).map((g) => ({
    ...g,
    items: g.items.map((p) => ({ ...localize(p, lang), num: p.num })),
  }));
  const all = groups.flatMap((g) => g.items);

  const kinds = CATEGORIES.map((kind) => ({ kind, count: all.filter((p) => p.category === kind).length })).filter(
    (k) => k.count > 0,
  );
  const active = kinds.some((k) => k.kind === vrsta) ? vrsta : null;

  const shown = groups
    .map((g) => ({ ...g, items: active ? g.items.filter((p) => p.category === active) : g.items }))
    .filter((g) => g.items.length > 0);
  const years = all.map((p) => p.year);
  const range = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "";

  return (
    <div className="sheet has-topbar" lang={lang}>
      <TopBar lang={lang} other={lang === "sl" ? "/en/archive" : "/archive"} middle={<span className="topbar-where">/{t.archive.toLowerCase()}</span>} />

      {/* The same quiet page as a project's writing: a narrow column of
          labels on the left, the list on the right, no rules. */}
      <main className="pg">
        <div className="pg-row">
          <span className="pg-label">
            {t.works(all.length)} · {range}
          </span>
          <nav className="pg-filters" aria-label={t.kindOfWork}>
            <Link href={base} className={active ? undefined : "is-on"}>
              {t.all.toLowerCase()}
            </Link>
            {kinds.map(({ kind: kindName }) => (
              <Link
                key={kindName}
                href={`${base}?vrsta=${encodeURIComponent(kindName)}`}
                className={active === kindName ? "is-on" : undefined}
              >
                {kind(lang, kindName).toLowerCase()}
              </Link>
            ))}
          </nav>
        </div>

        {shown.map((g) => (
          <section key={g.year} className="pg-row">
            <h2 className="pg-label">{g.year}</h2>
            <ul className="pg-list">
              {g.items.map((p) => (
                <li key={p.slug}>
                  <Link href={href(lang, `/projects/${p.slug}`)} className="pg-item">
                    <span className="pg-num">{p.num}</span>
                    <span className="pg-title">{p.title}</span>
                    <span className="pg-kind">{kind(lang, p.category)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      <Footer />
    </div>
  );
}
