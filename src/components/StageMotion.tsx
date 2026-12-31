"use client";

import { useEffect, useRef } from "react";
import { createStrip, stripInput, type Strip } from "@/lib/strip-engine";
import { glide, gliding } from "@/lib/glide";

/**
 * Runs a project's strip of pictures (ProjectStage): the strip itself, the
 * caption, count and line that follow it, the label at the pointer saying
 * which way a click goes, and the smooth way down to the writing.
 */
export default function StageMotion() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = anchor.current?.parentElement;
    if (!stage) return;
    const items = Array.from(stage.querySelectorAll<HTMLElement>(".ps-it"));
    if (items.length === 0) return;
    const caption = stage.querySelector<HTMLElement>(".ps-cap");
    const count = stage.querySelector<HTMLElement>(".ps-count");
    const line = stage.querySelector<HTMLElement>(".ps-line i");
    const cursor = stage.querySelector<HTMLElement>(".ps-cursor");
    const zones = Array.from(stage.querySelectorAll<HTMLElement>(".ps-hot span"));
    const down = stage.querySelector<HTMLAnchorElement>(".ps-down");
    const pad = (n: number) => String(n).padStart(2, "0");
    const n = items.length;

    const onChange = (i: number) => {
      if (caption) caption.textContent = items[i]?.dataset.cap ?? "";
      if (count) count.textContent = `${pad(i + 1)} / ${pad(n)}`;
      if (line) {
        line.style.width = `${100 / n}%`;
        line.style.left = `${(i * 100) / n}%`;
      }
    };
    // On a phone the picture fills the width and only slides, never resized
    // on the way, so it stays sharp; on a desktop the neighbours stand small.
    const phone = window.matchMedia("(max-width: 900px)").matches;
    const strip: Strip = createStrip(items, phone ? { small: 1, gap: 0.08, fade: true, colour: false, onChange } : { small: 0.3, gap: 0.05, fade: true, onChange });

    // While the pictures fill the screen; once scrolled to the text, the keys
    // and wheel belong to the page again.
    const onScreen = () => {
      const r = stage.getBoundingClientRect();
      return r.top > -r.height * 0.4 && r.bottom > window.innerHeight * 0.5;
    };
    const stopInput = stripInput(stage, () => strip, { vertical: () => false, active: onScreen });

    const label = (zone: HTMLElement) => {
      const next = strip.current + Number(zone.dataset.d);
      return next < 0 || next >= n ? "" : (zone.dataset.label ?? "");
    };
    const onMove = (e: MouseEvent) => {
      if (!cursor) return;
      const zone = e.currentTarget as HTMLElement;
      cursor.textContent = label(zone);
      cursor.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0) translate(-50%,-50%)`;
      cursor.classList.toggle("is-on", cursor.textContent !== "");
      zone.style.cursor = cursor.textContent ? "none" : "default";
    };
    const onLeave = () => cursor?.classList.remove("is-on");
    const onZoneClick = (e: MouseEvent) => {
      const zone = e.currentTarget as HTMLElement;
      strip.step(Number(zone.dataset.d));
      onMove(e);
    };
    const onDown = (e: MouseEvent) => {
      const target = document.getElementById("opis");
      if (!target) return;
      e.preventDefault();
      glide(Math.round(target.getBoundingClientRect().top - stage.getBoundingClientRect().top));
    };

    // Two stops, the pictures and the writing: a turn of the wheel between
    // them carries you all the way, never part of the way. (A finger and a
    // trackpad's glide are caught by the page's scroll snapping.)
    const info = document.getElementById("opis");
    let busy = 0;
    const onPageWheel = (e: WheelEvent) => {
      if (!info || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.ctrlKey) return;
      const now = performance.now();
      // Where the writing stands just under the bar: as far below the
      // pictures' top as it is now, wherever the page has scrolled to.
      const stop = Math.round(info.getBoundingClientRect().top - stage.getBoundingClientRect().top);
      const y = window.scrollY;
      if (now < busy) {
        if (y < stop + 4) e.preventDefault();
        return;
      }
      if (e.deltaY > 0 && y < stop - 2) {
        e.preventDefault();
        busy = now + 900;
        glide(stop);
      } else if (e.deltaY < 0 && y > 0 && y <= stop + 2) {
        e.preventDefault();
        busy = now + 900;
        glide(0);
      }
    };
    window.addEventListener("wheel", onPageWheel, { passive: false });

    // A finger: a push that comes to rest between the two stops is carried
    // on, to the writing if it went down, back to the pictures if it went up.
    // Once in the writing nothing pulls: it reads like any page.
    let settle = 0;
    let touching = false;
    let lastY = window.scrollY;
    let dir = 0;
    const finish = () => {
      if (touching || !info || gliding()) return;
      // A short page may not reach the writing's top; its end is the stop then.
      const stop = Math.min(
        Math.round(info.getBoundingClientRect().top - stage.getBoundingClientRect().top),
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const y = window.scrollY;
      if (y <= 1 || y >= stop - 2) return;
      glide(dir > 0 ? stop : 0);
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
    const onPageScroll = () => {
      const y = window.scrollY;
      if (y !== lastY) dir = y > lastY ? 1 : -1;
      lastY = y;
      if (touching) return;
      window.clearTimeout(settle);
      settle = window.setTimeout(finish, 140);
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("scroll", onPageScroll, { passive: true });

    zones.forEach((z) => {
      z.addEventListener("mousemove", onMove);
      z.addEventListener("mouseleave", onLeave);
      z.addEventListener("click", onZoneClick);
    });
    down?.addEventListener("click", onDown);
    const onResize = () => strip.layout();
    window.addEventListener("resize", onResize);
    stage.classList.add("is-live");

    return () => {
      stage.classList.remove("is-live");
      stopInput();
      strip.destroy();
      zones.forEach((z) => {
        z.removeEventListener("mousemove", onMove);
        z.removeEventListener("mouseleave", onLeave);
        z.removeEventListener("click", onZoneClick);
      });
      down?.removeEventListener("click", onDown);
      window.removeEventListener("wheel", onPageWheel);
      window.clearTimeout(settle);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("scroll", onPageScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <span ref={anchor} hidden />;
}
