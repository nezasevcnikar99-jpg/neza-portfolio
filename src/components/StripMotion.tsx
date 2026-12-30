"use client";

import { useEffect, useRef } from "react";

/**
 * Runs a strip that travels sideways, the index's or a project's: marks the
 * piece nearest the middle as the current one, moves the progress line and the
 * counter with it, brings a piece beside the middle one in when it is tapped
 * instead of opening it, and on the index runs the filters.
 *
 * Without JavaScript the strip still scrolls and snaps; every piece is simply
 * shown as the current one would be.
 */
export default function StripMotion() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wrap = anchor.current?.parentElement;
    const strip = wrap?.querySelector<HTMLElement>(".strip");
    if (!wrap || !strip) return;
    const all = Array.from(strip.children) as HTMLElement[];
    const line = wrap.querySelector<HTMLElement>(".strip-progress i");
    const counter = wrap.querySelector<HTMLElement>(".strip-count");
    const buttons = Array.from(wrap.querySelectorAll<HTMLButtonElement>(".strip-filters button"));
    let shown = all;
    let frame = 0;

    const pad = (n: number) => String(n).padStart(2, "0");
    const update = () => {
      frame = 0;
      const box = strip.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      let current = 0;
      let best = Infinity;
      shown.forEach((item, i) => {
        const r = item.getBoundingClientRect();
        const d = Math.abs(r.left + r.width / 2 - middle);
        if (d < best) {
          best = d;
          current = i;
        }
      });
      all.forEach((item) => item.classList.toggle("is-current", item === shown[current]));
      const n = Math.max(shown.length, 1);
      if (line) {
        line.style.width = `${100 / n}%`;
        line.style.left = `${(current * 100) / n}%`;
      }
      if (counter) counter.textContent = `${pad(current + 1)} / ${pad(n)}`;
    };
    const onScroll = () => {
      if (strip.scrollLeft > 8) wrap.classList.add("was-moved");
      if (!frame) frame = requestAnimationFrame(update);
    };

    const onClick = (e: MouseEvent) => {
      const item = (e.target as HTMLElement).closest<HTMLElement>(".strip > *");
      if (!item || item.classList.contains("is-current")) return;
      e.preventDefault();
      item.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    };

    const filter = (button: HTMLButtonElement) => {
      const group = button.dataset.g;
      buttons.forEach((b) => {
        b.classList.toggle("is-on", b === button);
        b.setAttribute("aria-pressed", String(b === button));
      });
      all.forEach((item) => (item.hidden = group !== "vse" && item.dataset.g !== group));
      shown = all.filter((item) => !item.hidden);
      strip.scrollLeft = 0;
      update();
    };
    const onFilter = (e: Event) => filter(e.currentTarget as HTMLButtonElement);

    wrap.classList.add("is-live");
    strip.addEventListener("scroll", onScroll, { passive: true });
    strip.addEventListener("click", onClick);
    window.addEventListener("resize", onScroll);
    buttons.forEach((b) => b.addEventListener("click", onFilter));
    update();

    return () => {
      wrap.classList.remove("is-live");
      strip.removeEventListener("scroll", onScroll);
      strip.removeEventListener("click", onClick);
      window.removeEventListener("resize", onScroll);
      buttons.forEach((b) => b.removeEventListener("click", onFilter));
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return <span ref={anchor} hidden />;
}
