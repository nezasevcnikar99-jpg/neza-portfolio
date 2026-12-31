"use client";

import { useEffect } from "react";

export const LANDING_KEY = "landing-passed";

/**
 * Takes the landing out once the grid has slid all the way over it, and moves
 * the scroll position up by the same height in the same frame, so nothing on
 * screen moves — the visitor simply can no longer scroll back to it. It stays
 * out for the rest of the visit.
 */
export default function LandingPass() {
  useEffect(() => {
    const root = document.documentElement;
    const landing = document.querySelector<HTMLElement>(".landing");
    if (!landing || root.classList.contains(LANDING_KEY)) return;

    const onScroll = () => {
      const height = landing.offsetHeight;
      const y = window.scrollY;
      if (y < height) return;
      // Target taken before the landing goes: reading scrollY after the class is
      // added forces a layout, the browser's own scroll anchoring already moves
      // the page up by the landing's height, and subtracting it again threw the
      // visitor back to the top.
      root.classList.add(LANDING_KEY);
      window.scrollTo(0, y - height);
      try {
        sessionStorage.setItem(LANDING_KEY, "1");
      } catch {
        // Private windows can refuse storage; the landing then just returns next visit.
      }
      window.removeEventListener("scroll", onScroll);
    };

    // A light push down from the landing carries you the whole way to the
    // work, as between a project's pictures and its writing; the rest of the
    // same swipe is swallowed, so it does not run on into the page.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let busy = 0;
    const onWheel = (e: WheelEvent) => {
      if (root.classList.contains(LANDING_KEY)) {
        if (performance.now() < busy) e.preventDefault();
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.ctrlKey) return;
      const now = performance.now();
      if (now < busy) {
        e.preventDefault();
        return;
      }
      if (e.deltaY > 0 && window.scrollY < landing.offsetHeight - 2) {
        e.preventDefault();
        busy = now + 900;
        window.scrollTo({ top: landing.offsetHeight, behavior: reduced ? "auto" : "smooth" });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
    };
  }, []);

  return null;
}
