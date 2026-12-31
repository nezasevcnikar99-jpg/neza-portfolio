import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";
import { getSettings } from "@/lib/settings";
import { T, type Lang } from "@/lib/i18n";

/** The contact page, in either language. */
export default async function ContactView({ lang }: { lang: Lang }) {
  const settings = await getSettings();
  const t = T[lang];

  return (
    <div className="sheet has-topbar" lang={lang}>
      <TopBar lang={lang} other={lang === "sl" ? "/en/contact" : "/kontakt"} middle={<span className="topbar-where">/{t.contact.toLowerCase()}</span>} />

      <main className="pg">
        <div className="pg-row">
          <span className="pg-label">{t.mail}</span>
          <a href={`mailto:${settings.email}`} className="pg-lead">
            {settings.email}
          </a>
        </div>

        {settings.phone?.trim() && (
          <div className="pg-row">
            <span className="pg-label">{t.phone}</span>
            <a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`} className="pg-lead">
              {settings.phone.trim()}
            </a>
          </div>
        )}

        {settings.linkedin?.trim() && (
          <div className="pg-row">
            <span className="pg-label">LinkedIn</span>
            <a href={settings.linkedin.trim()} className="pg-lines" target="_blank" rel="noopener noreferrer">
              {settings.linkedin.trim().replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
            </a>
          </div>
        )}

        <div className="pg-row">
          <span />
          <p className="pg-text">
            {(lang === "en" ? settings.contactTextEn : settings.contactText)?.trim() || t.contactText}
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
