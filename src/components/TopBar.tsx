import Link from "next/link";
import type React from "react";
import { getSettings } from "@/lib/settings";
import { href, T, type Lang } from "@/lib/i18n";

/**
 * The desktop's quiet masthead over the index and a project: the name on the
 * left, where you are in the middle, the pages and the language on the right.
 * On a project the pages give way to a cross that closes it. It stays at the
 * top while the page moves under it. On a phone the bar keeps only the name
 * and a menu that opens the pages and the language; on a project only the
 * title and the cross.
 */
export default async function TopBar({
  lang = "sl",
  other,
  middle,
  close,
}: {
  lang?: Lang;
  /** This page in the other language, for the switch. */
  other?: string;
  middle: React.ReactNode;
  /** On a project: where the cross leads. */
  close?: string;
}) {
  const settings = await getSettings();
  const t = T[lang];
  const pages = (
    <>
      <Link href={href(lang, "/archive")}>{t.archive.toLowerCase()}</Link>
      <Link href={href(lang, "/about")}>{t.about.toLowerCase()}</Link>
      <Link href={href(lang, "/kontakt")}>{t.contact.toLowerCase()}</Link>
    </>
  );

  return (
    // Its own layer in a page change: it stays put while the page under it fades.
    <div className="topbar" style={{ viewTransitionName: "topbar" }}>
      <Link href={href(lang, "/")} className="topbar-name">
        {settings.name}
      </Link>
      <div className="topbar-mid">{middle}</div>
      <nav className="topbar-r">
        {!close && <span className="topbar-pages">{pages}</span>}
        {other && (
          <span className="topbar-lang">
            {lang === "sl" ? (
              <>
                <b>SL</b> /{" "}
                <Link href={other} hrefLang="en" aria-label={t.switchLabel}>
                  EN
                </Link>
              </>
            ) : (
              <>
                <Link href={other} hrefLang="sl" aria-label={t.switchLabel}>
                  SL
                </Link>{" "}
                / <b>EN</b>
              </>
            )}
          </span>
        )}
        {close && (
          <Link
            href={close}
            className="topbar-x"
            aria-label={lang === "en" ? "Close" : "Zapri"}
            transitionTypes={["nav-back"]}
          >
            ×
          </Link>
        )}
      </nav>
      {!close && (
        <details className="topbar-menu">
          <summary>{lang === "en" ? "menu" : "meni"}</summary>
          <nav>
            {pages}
            {other && (
              <Link href={other} hrefLang={lang === "sl" ? "en" : "sl"} aria-label={t.switchLabel}>
                {lang === "sl" ? "EN" : "SL"}
              </Link>
            )}
          </nav>
        </details>
      )}
    </div>
  );
}
