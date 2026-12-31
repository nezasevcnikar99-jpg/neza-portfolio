import type { Metadata } from "next";
import Link from "next/link";
import TopBar from "@/components/TopBar";
import Footer from "@/components/Footer";

export const metadata: Metadata = { title: "Stran ne obstaja" };

export const dynamic = "force-dynamic";

/** A missing page, in the same quiet manner as the rest. */
export default function NotFound() {
  return (
    <div className="sheet has-topbar">
      <TopBar middle={<span className="topbar-where">/404</span>} />

      <main className="pg">
        <div className="pg-row">
          <span className="pg-label">404</span>
          <div className="pg-lines">
            <p className="pg-lead" style={{ margin: 0 }}>
              Te strani ni.
            </p>
            <p className="pg-text">Povezava je morda zastarela ali napačno prepisana.</p>
            <Link href="/" className="pg-text">
              ← nazaj na projekte
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
