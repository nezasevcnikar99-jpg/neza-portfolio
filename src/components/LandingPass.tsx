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

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A finger's push that comes to rest part of the way (a phone's glide
    // stops where it likes) is carried the rest of the way to the work; one
    // that barely left the landing goes back to it.
    let settle = 0;
    let touching = false;
    const finish = () => {
      if (touching || root.classList.contains(LANDING_KEY)) return;
      const height = landing.offsetHeight;
      const y = window.scrollY;
      if (y <= 0 || y >= height - 1) return;
      window.scrollTo({ top: y > 40 ? height : 0, behavior: reduced ? "auto" : "smooth" });
    };
    const onTouchStart = () => {
      touching = true;
      window.clearTimeout(settle);
    };
    const onTouchEnd = () => {
      touching = false;
      window.clearTimeout(settle);
      settle = window.setTimeout(finish, 140);
    };

    const onScroll = () => {
      const height = landing.offsetHeight;
      const y = window.scrollY;
      if (y < height - 1) {
        window.clearTimeout(settle);
        settle = window.setTimeout(finish, 140);
        return;
      }
      window.clearTimeout(settle);
      // Target taken before the landing goes: reading scrollY after the class is
      // added forces a layout, the browser's own scroll anchoring already moves
      // the page up by the landing's height, and subtracting it again threw the
      // visitor back to the top.
      root.classList.add(LANDING_KEY);
      window.scrollTo(0, Math.max(0, y - height));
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
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    onScroll();
    return () => {
      window.clearTimeout(settle);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
    };
  }, []);

  return null;
}
