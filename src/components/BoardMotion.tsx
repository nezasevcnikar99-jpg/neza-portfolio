"use client";

import { useEffect, useRef } from "react";
import { createStrip, stripInput, type Strip } from "@/lib/strip-engine";

const KEY = "index-view";

/**
 * Runs the desktop index (IndexBoard): the switch between grid and strip,
 * remembered for the visit; the filters; the grid's cells kept to whole
 * pixels, so every rule and cross lands on a full pixel; the grid drawing
 * itself in the first time it comes into view; and the strip.
 */
export default function BoardMotion() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = anchor.current?.parentElement;
    const grid = root?.querySelector<HTMLElement>(".bd-grid");
    const stage = root?.querySelector<HTMLElement>(".bd-stage");
    if (!root || !grid || !stage) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cells = Array.from(grid.querySelectorAll<HTMLElement>(".bd-cell"));
    const items = Array.from(stage.querySelectorAll<HTMLElement>(".bd-it"));
    const caption = stage.querySelector<HTMLElement>(".bd-scap");
    const line = root.querySelector<HTMLElement>(".bd-line i");
    const viewButtons = Array.from(root.querySelectorAll<HTMLButtonElement>(".bd-views button"));
    const filterButtons = Array.from(root.querySelectorAll<HTMLButtonElement>(".bd-filters button"));
    const where = document.querySelector<HTMLElement>(".topbar-where");

    let group = "vse";
    let shown = items;
    let strip: Strip | null = null;

    // Whole-pixel cells: the column count comes from the stylesheet (2 to 5 by
    // width), the cell size is rounded down and the grid centred.
    const snap = () => {
      grid.style.removeProperty("--m");
      grid.style.width = "";
      const n = Number(getComputedStyle(grid).getPropertyValue("--n")) || 4;
      const box = grid.parentElement!;
      const cs = getComputedStyle(box);
      const w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const m = Math.floor(w / n);
      grid.style.setProperty("--m", `${m}px`);
      grid.style.width = `${m * n}px`;
    };

    const draw = () => {
      if (reduced || grid.classList.contains("is-waiting")) return;
      grid.classList.remove("is-drawing");
      void grid.offsetWidth;
      grid.classList.add("is-drawing");
    };

    const pad = (n: number) => String(n).padStart(2, "0");
    const onChange = (i: number) => {
      const el = shown[i];
      if (line) {
        const n = Math.max(shown.length, 1);
        line.style.width = `${100 / n}%`;
        line.style.left = `${(i * 100) / n}%`;
      }
      if (!caption || !el) return;
      caption.classList.add("is-fading");
      window.setTimeout(() => {
        caption.innerHTML = "";
        const parts: [string, string][] = [
          ["bd-g", el.dataset.n ?? pad(i + 1)],
          ["bd-t", el.dataset.t ?? ""],
          ["bd-g", el.dataset.k ?? ""],
          ["bd-g", el.dataset.y ?? ""],
        ];
        parts.forEach(([cls, text]) => {
          const s = document.createElement("span");
          s.className = cls;
          s.textContent = text;
          caption.append(s);
        });
        caption.classList.remove("is-fading");
      }, reduced ? 0 : 160);
    };

    const ensureStrip = () => {
      if (!strip) strip = createStrip(shown, { small: 0.42, gap: 0.2, onChange });
      else strip.layout();
    };

    const setView = (v: string, remember = true) => {
      root.dataset.view = v;
      viewButtons.forEach((b) => {
        const on = b.dataset.v === v;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (remember) {
        try {
          sessionStorage.setItem(KEY, v);
        } catch {}
      }
      if (v === "strip") ensureStrip();
      else {
        snap();
        draw();
      }
    };

    const setGroup = (button: HTMLButtonElement) => {
      group = button.dataset.g ?? "vse";
      filterButtons.forEach((b) => {
        const on = b === button;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (where) where.textContent = `/${button.dataset.label ?? group}`;
      let o = 0;
      cells.forEach((c) => {
        c.hidden = group !== "vse" && c.dataset.g !== group;
        if (!c.hidden) c.style.setProperty("--o", String(o++));
      });
      items.forEach((it) => (it.hidden = group !== "vse" && it.dataset.g !== group));
      shown = items.filter((it) => !it.hidden);
      if (strip) strip.setItems(shown);
      if (root.dataset.view === "grid") draw();
    };

    // In the strip a click on the middle piece opens it; anywhere else it
    // moves the strip, back on the left half and on on the right, and the
    // pointer says so.
    const cursor = stage.querySelector<HTMLElement>(".ps-cursor");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const way = (e: MouseEvent) => {
      if (!strip || root.dataset.view !== "strip") return 0;
      const el = (e.target as HTMLElement).closest<HTMLElement>(".bd-it");
      if (el && shown.indexOf(el) === strip.current) return 0;
      const r = stage.getBoundingClientRect();
      const d = e.clientX < r.left + r.width / 2 ? -1 : 1;
      const next = strip.current + d;
      return next < 0 || next >= shown.length ? 0 : d;
    };
    const onStageMove = (e: MouseEvent) => {
      if (!cursor || !fine.matches) return;
      const d = way(e);
      cursor.textContent = d ? (d < 0 ? cursor.dataset.back : cursor.dataset.next) ?? "" : "";
      cursor.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0) translate(-50%,-50%)`;
      cursor.classList.toggle("is-on", d !== 0);
      stage.classList.toggle("is-stepping", d !== 0);
    };
    const onStageLeave = () => {
      cursor?.classList.remove("is-on");
      stage.classList.remove("is-stepping");
    };
    const onItemClick = (e: MouseEvent) => {
      if (!strip || root.dataset.view !== "strip") return;
      const d = way(e);
      const el = (e.target as HTMLElement).closest<HTMLElement>(".bd-it");
      if (el && shown.indexOf(el) === strip.current) return;
      e.preventDefault();
      if (d) strip.step(d);
      onStageMove(e);
    };

    const onView = (e: Event) => setView((e.currentTarget as HTMLButtonElement).dataset.v ?? "grid");
    const onFilter = (e: Event) => setGroup(e.currentTarget as HTMLButtonElement);
    const onResize = () => {
      if (root.dataset.view === "grid") snap();
      else strip?.layout();
    };

    // The grid draws itself in the first time it is seen, not behind the landing.
    let seen: IntersectionObserver | null = null;
    if (!reduced) {
      grid.classList.add("is-waiting");
      seen = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) {
          grid.classList.remove("is-waiting");
          draw();
          seen?.disconnect();
        }
      });
      seen.observe(grid);
    }

    const stopInput = stripInput(stage, () => strip, {
      vertical: () => true,
      active: () => root.dataset.view === "strip",
    });

    viewButtons.forEach((b) => b.addEventListener("click", onView));
    filterButtons.forEach((b) => b.addEventListener("click", onFilter));
    stage.addEventListener("click", onItemClick);
    stage.addEventListener("mousemove", onStageMove);
    stage.addEventListener("mouseleave", onStageLeave);
    window.addEventListener("resize", onResize);

    root.classList.add("is-live");
    // A phone has the strip only; the grid is the desktop's choice.
    const phone = window.matchMedia("(max-width: 900px)");
    let start = "grid";
    try {
      start = sessionStorage.getItem(KEY) === "strip" ? "strip" : "grid";
    } catch {}
    setView(phone.matches ? "strip" : start, false);
    const onPhone = () => {
      if (phone.matches) setView("strip", false);
    };
    phone.addEventListener("change", onPhone);

    return () => {
      root.classList.remove("is-live");
      phone.removeEventListener("change", onPhone);
      grid.classList.remove("is-waiting", "is-drawing");
      seen?.disconnect();
      stopInput();
      strip?.destroy();
      viewButtons.forEach((b) => b.removeEventListener("click", onView));
      filterButtons.forEach((b) => b.removeEventListener("click", onFilter));
      stage.removeEventListener("click", onItemClick);
      stage.removeEventListener("mousemove", onStageMove);
      stage.removeEventListener("mouseleave", onStageLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <span ref={anchor} hidden />;
}
