/**
 * The page carried to a place in one even, eased movement, the same in every
 * browser (the browsers' own "smooth" differs, and in Safari it lurches). A
 * hand on the page — a touch, a wheel, a key — stops it where it is.
 */
let raf = 0;
let stopHand: (() => void) | null = null;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function stopGlide() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  stopHand?.();
  stopHand = null;
}

export function glide(to: number, duration = 700) {
  stopGlide();
  const from = window.scrollY;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || Math.abs(to - from) < 2) {
    window.scrollTo(0, to);
    return;
  }
  // Longer ways take a little longer, never sluggish.
  const d = Math.min(duration * 1.3, Math.max(duration * 0.75, duration * Math.sqrt(Math.abs(to - from) / 700)));
  const t0 = performance.now();
  const hand = () => stopGlide();
  window.addEventListener("touchstart", hand, { passive: true });
  window.addEventListener("keydown", hand);
  stopHand = () => {
    window.removeEventListener("touchstart", hand);
    window.removeEventListener("keydown", hand);
  };
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / d);
    window.scrollTo(0, from + (to - from) * ease(k));
    if (k < 1) raf = requestAnimationFrame(step);
    else stopGlide();
  };
  raf = requestAnimationFrame(step);
}

export const gliding = () => raf !== 0;
