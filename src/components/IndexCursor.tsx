"use client";

import { useEffect, useRef } from "react";

/**
 * The desktop columns' two motions. The project's name, kind, year and line
 * follow the pointer over its picture, in place of a caption beside it. And
 * pieces rise into place as they come into view, column by column.
 *
 * Only where a mouse hovers and reduced motion is not asked for; elsewhere the
 * columns simply stand, and the name is in each link's label.
 */
export default function IndexCursor() {
  const label = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".index-cols");
    const box = label.current;
    if (!root || !box) return;
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const items = Array.from(root.querySelectorAll<HTMLElement>(".col-item"));
    const cleanup: (() => void)[] = [];

    // --- Rising into place ---
    if (!still.matches && "IntersectionObserver" in window) {
      const seen = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            e.target.classList.add("is-in");
            seen.unobserve(e.target);
          }
        },
        { rootMargin: "0px 0px -6% 0px" }
      );
      root.classList.add("reveal");
      items.forEach((item) => seen.observe(item));
      cleanup.push(() => seen.disconnect());
    }

    // --- The name at the pointer ---
    if (hover.matches) {
      const [title, meta, quote] = Array.from(box.children) as HTMLElement[];
      let x = 0;
      let y = 0;
      let frame = 0;
      const place = () => {
        frame = 0;
        // Kept on the screen: near the right edge it hangs to the left instead.
        const flip = x + box.offsetWidth + 24 > window.innerWidth;
        box.style.transform = `translate(${flip ? x - box.offsetWidth - 14 : x + 14}px, ${y + 14}px)`;
      };
      const move = (e: PointerEvent) => {
        x = e.clientX;
        y = e.clientY;
        if (!frame) frame = requestAnimationFrame(place);
      };
      const enter = (e: PointerEvent) => {
        const item = e.currentTarget as HTMLElement;
        title.textContent = item.dataset.title ?? "";
        meta.textContent = item.dataset.meta ?? "";
        quote.textContent = item.dataset.quote ?? "";
        quote.hidden = !item.dataset.quote;
        move(e);
        box.classList.add("is-on");
      };
      const leave = () => box.classList.remove("is-on");

      root.classList.add("has-cursor");
      items.forEach((item) => {
        item.addEventListener("pointerenter", enter);
        item.addEventListener("pointermove", move);
        item.addEventListener("pointerleave", leave);
      });
      cleanup.push(() => {
        root.classList.remove("has-cursor");
        if (frame) cancelAnimationFrame(frame);
        items.forEach((item) => {
          item.removeEventListener("pointerenter", enter);
          item.removeEventListener("pointermove", move);
          item.removeEventListener("pointerleave", leave);
        });
      });
    }

    return () => cleanup.forEach((fn) => fn());
  }, []);

  return (
    <div ref={label} className="col-cursor" aria-hidden="true">
      <span className="col-cursor-title" />
      <span className="col-cursor-meta" />
      <span className="col-cursor-quote" />
    </div>
  );
}
