import Footer from "@/components/Footer";
import IndexBoard from "@/components/IndexBoard";
import TopBar from "@/components/TopBar";
import Landing from "@/components/Landing";
import PageMotion from "@/components/PageMotion";
import LandingPass from "@/components/LandingPass";
import { getAllProjects } from "@/lib/projects-data";
import { getHome, getSettings } from "@/lib/settings";
import type { Media } from "@/payload-types";
import { counterpart, href, type Lang } from "@/lib/i18n";

/** The front page, in either language: the landing, then the grid of work. */
export default async function HomeView({ lang }: { lang: Lang }) {
  const [home, projects, settings] = await Promise.all([getHome(), getAllProjects(), getSettings()]);

  const media = typeof home.landingMedia === "object" ? (home.landingMedia as Media | null) : null;
  const poster = typeof home.landingPoster === "object" ? (home.landingPoster as Media | null) : null;

  return (
    <>
      {/* Runs while the page is still being read, before anything is painted, so a
          visitor who already passed the landing never sees it flash. */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "try{var h=document.documentElement;if(sessionStorage.getItem('landing-passed'))h.classList.add('landing-passed');else if(matchMedia('(pointer: coarse)').matches)h.classList.add('landing-touch')}catch(e){}",
        }}
      />
      <LandingPass />
      <Landing
        media={media}
        poster={poster}
        quote={home.heroLead}
        source={home.heroAccent ?? ""}
        label={(lang === "en" ? home.heroDescriptionEn?.trim() || "Portfolio" : home.heroDescription) ?? ""}
        name={settings.name}
        light={home.landingLight === true}
      />

      <PageMotion>
        <div className="sheet after-landing has-topbar" lang={lang}>
          <TopBar
            lang={lang}
            other={counterpart(lang, href(lang, "/"))}
            middle={<span className="topbar-where">/{lang === "en" ? "all" : "vse"}</span>}
          />
          <IndexBoard projects={projects} lang={lang} />
          <Footer />
        </div>
      </PageMotion>
    </>
  );
}
