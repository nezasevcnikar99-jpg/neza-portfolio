import { RichText } from "@payloadcms/richtext-lexical/react";
import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";
import { getAbout, getSettings } from "@/lib/settings";
import type { Media } from "@/payload-types";
import { localizeAbout, T, type Lang } from "@/lib/i18n";

/** The about page, in either language. */
export default async function AboutView({ lang }: { lang: Lang }) {
  const [found, settings] = await Promise.all([getAbout(), getSettings()]);
  const about = localizeAbout(found, lang);
  const t = T[lang];
  const doc = typeof about.portrait === "object" ? (about.portrait as Media | null) : null;
  const portrait = doc?.mimeType?.startsWith("image/") ? doc : null;

  // Work is kept in the same list as schooling in the admin; a row written
  // "Delovne izkušnje - …" is listed under its own heading instead.
  const WORK = /^\s*(delovne izkušnje|work experience)\s*[-–—:]\s*/i;
  // Newest first, whatever order they were typed in: by when it ended (an
  // ongoing one, "danes", counts as now), then by when it began.
  const span = (range: string) => {
    const years = (range.match(/\d{4}/g) ?? []).map(Number);
    const start = years[0] ?? 0;
    const end = /danes|today|present|now|zdaj/i.test(range) ? 9999 : (years[years.length - 1] ?? start);
    return [end, start];
  };
  const newest = (a: { dateRange: string }, b: { dateRange: string }) => {
    const [ea, sa] = span(a.dateRange);
    const [eb, sb] = span(b.dateRange);
    return eb - ea || sb - sa;
  };
  const rows = [...(about.education ?? [])].sort(newest);
  const education = rows.filter((item) => !WORK.test(item.label));
  const work = rows
    .filter((item) => WORK.test(item.label))
    .map((item) => ({ ...item, label: item.label.replace(WORK, "") }));

  const factRows = [
    { title: t.education, items: education },
    { title: t.work, items: work },
  ].filter((row) => row.items.length > 0);

  return (
    <div className="sheet has-topbar" lang={lang}>
      <TopBar lang={lang} other={lang === "sl" ? "/en/about" : "/about"} middle={<span className="topbar-where">/{t.about.toLowerCase()}</span>} />

      <main className="pg">
        <div className="pg-row">
          <div className="pg-side">
            {portrait?.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={portrait.url}
                alt={portrait.alt}
                className="pg-portrait"
                style={{ objectPosition: `${portrait.focalX ?? 50}% ${portrait.focalY ?? 50}%` }}
              />
            )}
          </div>
          <div className="pg-bio">{about.bio && <RichText data={about.bio} />}</div>
        </div>

        <div className="pg-row">
          <span className="pg-label">{t.contactLabel}</span>
          <div className="pg-lines">
            <a href={`mailto:${settings.email}`}>{settings.email}</a>
            {settings.phone?.trim() && <a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone.trim()}</a>}
          </div>
        </div>

        {factRows.map((row) => (
          <div key={row.title} className="pg-row">
            <span className="pg-label">{row.title}</span>
            <ul className="pg-list">
              {row.items.map((item, i) => (
                <li key={item.id ?? i} className="pg-fact">
                  <span>{item.label}</span>
                  {/* "2017 - 2021" and "2025-2026" typed either way, set as a range. */}
                  <span className="pg-kind">{item.dateRange.replace(/\s*[-–]\s*/g, " – ")}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {(about.skills ?? []).length > 0 && (
          <div className="pg-row">
            <span className="pg-label">{t.skills}</span>
            <p className="pg-text">{(about.skills ?? []).map((s) => s.skill).join(" · ")}</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
