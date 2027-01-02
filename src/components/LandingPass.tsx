"use client";

import { useEffect } from "react";
import { glide, gliding, stopGlide } from "@/lib/glide";

export const LANDING_KEY = "landing-passed";
export const TOUCH_KEY = "landing-touch";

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

    // On a touch screen the landing does not scroll at all: it lies over the
    // page, follows the finger up and, let go, slides away in one movement the
    // screen draws by itself. Scrolling it away instead meant the script had to
    // take over from the phone's own glide, and the hand-over stuttered.
    if (window.matchMedia("(pointer: coarse)").matches && (root.classList.contains(TOUCH_KEY) || window.scrollY < 2)) {
      root.classList.add(TOUCH_KEY);
      return slideAway(root, landing);
    }

    // A finger's push that comes to rest part of the way (a phone's glide
    // stops where it likes) is carried the rest of the way to the work; one
    // that barely left the landing goes back to it.
    let settle = 0;
    let touching = false;
    const finish = () => {
      if (touching || gliding() || root.classList.contains(LANDING_KEY)) return;
      const height = landing.offsetHeight;
      const y = window.scrollY;
      if (y <= 0 || y >= height - 1) return;
      glide(y > 40 ? height : 0);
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
      stopGlide();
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
        busy = now + 1000;
        glide(landing.offsetHeight);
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

function slideAway(root: HTMLElement, landing: HTMLElement) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = "cubic-bezier(0.22, 0.61, 0.36, 1)";
  let startY = 0;
  let lastY = 0;
  let lastT = 0;
  let dy = 0;
  let v = 0;
  let dragging = false;
  let gone = false;
  let timer = 0;

  const move = (y: number, ms = 0) => {
    landing.style.transition = ms ? `transform ${ms}ms ${ease}` : "none";
    landing.style.transform = y ? `translate3d(0, ${y}px, 0)` : "";
  };

  const pass = () => {
    root.classList.add(LANDING_KEY);
    landing.style.transition = "";
    landing.style.transform = "";
    window.scrollTo(0, 0);
    try {
      sessionStorage.setItem(LANDING_KEY, "1");
    } catch {
      // Private windows can refuse storage; the landing then just returns next visit.
    }
  };

  const leave = () => {
    if (gone) return;
    gone = true;
    dragging = false;
    if (reduced) return pass();
    const h = landing.offsetHeight;
    const left = h + Math.min(0, dy);
    // A quick flick goes at its own speed, a slow push still goes briskly.
    const ms = Math.round(Math.min(520, Math.max(300, left / Math.max(Math.abs(v), 1.6))));
    move(-h, ms);
    timer = window.setTimeout(pass, ms + 40);
  };

  const onStart = (e: TouchEvent) => {
    if (gone) return;
    const y = e.touches[0].clientY;
    startY = lastY = y;
    lastT = e.timeStamp;
    dy = 0;
    v = 0;
    dragging = true;
    move(0);
  };
  const onMove = (e: TouchEvent) => {
    if (!dragging) return;
    e.preventDefault();
    const y = e.touches[0].clientY;
    const dt = Math.max(1, e.timeStamp - lastT);
    v = 0.7 * ((y - lastY) / dt) + 0.3 * v;
    lastY = y;
    lastT = e.timeStamp;
    dy = y - startY;
    move(Math.min(0, dy));
  };
  const onEnd = (e: TouchEvent) => {
    if (!dragging) return;
    dragging = false;
    // A finger that stopped before it lifted has no speed left.
    if (e.timeStamp - lastT > 90) v = 0;
    const tap = Math.abs(dy) < 6 && (e.target as Element | null)?.closest?.(".landing-bottom");
    if (dy < -36 || v < -0.3 || tap) leave();
    else move(0, dy < 0 ? 320 : 0);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
      e.preventDefault();
      leave();
    }
  };

  landing.addEventListener("touchstart", onStart, { passive: true });
  landing.addEventListener("touchmove", onMove, { passive: false });
  landing.addEventListener("touchend", onEnd, { passive: true });
  landing.addEventListener("touchcancel", onEnd, { passive: true });
  window.addEventListener("keydown", onKey);
  return () => {
    window.clearTimeout(timer);
    landing.removeEventListener("touchstart", onStart);
    landing.removeEventListener("touchmove", onMove);
    landing.removeEventListener("touchend", onEnd);
    landing.removeEventListener("touchcancel", onEnd);
    window.removeEventListener("keydown", onKey);
  };
}
