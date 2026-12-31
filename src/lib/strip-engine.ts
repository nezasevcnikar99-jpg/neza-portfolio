/**
 * One strip that travels sideways, shared by the index's strip and a project's
 * pictures, on a desktop and on a phone. The piece in the middle stands at full size and in
 * colour; the others shrink and turn grey with their distance from it, so the
 * move between two pieces is one continuous change rather than a jump.
 *
 * Every frame touches only transform and opacity, which the browser hands to
 * the graphics card, so the motion stays smooth. Colour is not a filter that
 * changes: each piece has a grey picture under a colour one, and the colour
 * one fades.
 */
export type Strip = {
  go: (i: number) => void;
  step: (d: number) => void;
  layout: () => void;
  setItems: (items: HTMLElement[]) => void;
  /** Hold the strip under a finger or the mouse, moved this many pixels. */
  drag: (px: number) => void;
  /** Let go: on to the next piece in direction d, or back where it was (0). */
  release: (d: number) => void;
  readonly current: number;
  destroy: () => void;
};

type Options = {
  /** How large a piece beside the middle stands, as a share of the middle one. */
  small: number;
  /** Gap between pieces, as a share of the middle one. */
  gap: number;
  /** Fade the pieces beside the middle as well as shrinking them. */
  fade?: boolean;
  /** Turn the pieces beside the middle grey (default); off where they are
   *  never seen beside it, which spares the phone a fade every frame. */
  colour?: boolean;
  onChange: (i: number) => void;
};

const DURATION = 720;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export function createStrip(initial: HTMLElement[], o: Options): Strip {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let items = initial;
  const pick = (list: HTMLElement[]) => (o.colour === false ? list.map(() => null) : list.map((el) => el.querySelector<HTMLElement>(".is-col")));
  let colours = pick(items);
  let dur = DURATION;
  let pos = 0;
  let from = 0;
  let target = 0;
  let t0 = 0;
  let raf = 0;

  // Sizes are read once, not every frame: a frame only writes.
  let big = 0;
  let half = 0;
  const measure = () => {
    big = items[0]?.offsetWidth ?? 0;
    half = (items[0]?.parentElement?.clientWidth ?? window.innerWidth) / 2;
  };

  const render = () => {
    const small = big * o.small;
    const gap = big * o.gap;
    items.forEach((el, i) => {
      const d = i - pos;
      const a = Math.abs(d);
      const t = Math.min(1, a);
      const scale = 1 - (1 - o.small) * t;
      const x = Math.sign(d) * (t * (big / 2 + gap + small / 2) + Math.max(0, a - 1) * (small + gap));
      // A piece wholly off the screen is not drawn at all, so a phone only
      // ever moves the one or two pictures that can be seen.
      const off = Math.abs(x) - (big * scale) / 2 > half + 8;
      el.style.visibility = off ? "hidden" : "";
      // On screen: its colour fades on the graphics card, not repainted.
      if (el.classList.contains("is-near") === off) el.classList.toggle("is-near", !off);
      if (off) return;
      el.style.transform = `translate3d(${x}px,0,0) scale(${scale})`;
      el.style.opacity = o.fade ? String(1 - Math.min(0.55, t * 0.55)) : "";
      const now = a < 0.5;
      if (el.classList.contains("is-current") !== now) el.classList.toggle("is-current", now);
      const c = colours[i];
      if (c) c.style.opacity = String(1 - t);
    });
  };

  const layout = () => {
    measure();
    render();
  };

  const tick = (now: number) => {
    const k = reduced ? 1 : Math.min(1, (now - t0) / dur);
    pos = from + (target - from) * ease(k);
    render();
    if (k < 1) raf = requestAnimationFrame(tick);
    else {
      pos = target;
      raf = 0;
    }
  };

  const go = (i: number) => {
    const n = Math.max(0, Math.min(items.length - 1, Math.round(i)));
    if (n === target && pos === n) return;
    const changed = n !== target;
    from = pos;
    target = n;
    dur = DURATION;
    t0 = performance.now();
    if (!raf) raf = requestAnimationFrame(tick);
    if (changed) o.onChange(n);
  };

  const setItems = (next: HTMLElement[]) => {
    items.forEach((el) => {
      el.style.transform = "";
      el.style.opacity = "";
      el.style.visibility = "";
      el.classList.remove("is-current");
    });
    items = next;
    colours = pick(items);
    pos = from = target = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    layout();
    o.onChange(0);
  };

  // One piece's step, in pixels: the middle piece's half, the gap, the next
  // one's half. A drag of that far moves the strip by one whole piece.
  const unit = () => Math.max(1, big / 2 + big * o.gap + (big * o.small) / 2);

  // A finger sends more moves than the screen has frames: draw once a frame.
  let held = 0;
  const drag = (px: number) => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    const last = items.length - 1;
    let p = target - px / unit();
    // Past either end it gives, but only a little.
    if (p < 0) p = p / 3;
    if (p > last) p = last + (p - last) / 3;
    pos = p;
    from = p;
    if (!held)
      held = requestAnimationFrame(() => {
        held = 0;
        render();
      });
  };

  const release = (d: number) => {
    if (held) cancelAnimationFrame(held);
    held = 0;
    const n = Math.max(0, Math.min(items.length - 1, target + d));
    from = pos;
    if (n !== target) {
      target = n;
      o.onChange(n);
    }
    // After a drag only the rest of the way is left: a shorter glide, so it
    // carries on at about the pace the finger let go with.
    dur = Math.max(260, DURATION * Math.min(1, Math.abs(target - pos)));
    t0 = performance.now();
    if (!raf) raf = requestAnimationFrame(tick);
  };

  layout();
  o.onChange(0);

  return {
    go,
    step: (d) => go(target + d),
    layout,
    setItems,
    drag,
    release,
    get current() {
      return target;
    },
    destroy: () => raf && cancelAnimationFrame(raf),
  };
}

/**
 * Sideways input for a strip: a sideways swipe on a trackpad, a drag with the
 * mouse or a finger, and the arrow keys. A vertical wheel moves it only where
 * `vertical` allows, so on a project the page still scrolls down to the text.
 */
export function stripInput(
  area: HTMLElement,
  strip: () => Strip | null,
  { vertical, active }: { vertical: () => boolean; active: () => boolean }
) {
  // One swipe, one picture. A trackpad or a free-spinning wheel keeps sending
  // events long after the hand has stopped (momentum), ever weaker. After a
  // step the strip ignores that fading tail, but a new swipe shows itself at
  // once — the events grow strong again, or turn the other way — and is
  // taken straight away rather than waited out.
  let acc = 0;
  let held = false;
  let since = 0;
  let quiet = 0;
  let last = 0;
  let lastSign = 0;
  // A swipe still gathers speed for a moment after it has moved the strip;
  // only once it has begun to fade can a rise mean a new one.
  let fading = false;
  const release = () => {
    held = false;
    acc = 0;
  };
  const onWheel = (e: WheelEvent) => {
    const s = strip();
    if (!s || !active()) return;
    const side = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!side && !vertical()) return;
    e.preventDefault();
    const delta = side ? e.deltaX : e.deltaY;
    const mag = Math.abs(delta);
    const sign = Math.sign(delta);
    if (held) {
      window.clearTimeout(quiet);
      if (mag < last * 0.97) fading = true;
      const fresh = (fading && mag > 10 && mag > last * 1.6) || (sign !== 0 && sign !== lastSign && mag > 4);
      last = mag;
      if (sign) lastSign = sign;
      if (fresh || performance.now() - since > 1000) release();
      else {
        quiet = window.setTimeout(release, 160);
        return;
      }
    }
    last = mag;
    if (sign) lastSign = sign;
    acc += delta;
    if (Math.abs(acc) > 40) {
      s.step(Math.sign(acc));
      acc = 0;
      held = true;
      fading = false;
      since = performance.now();
      quiet = window.setTimeout(release, 160);
    }
  };
  // A finger or the mouse held down carries the strip with it; let go past a
  // short way and it goes on to the next piece, else it settles back.
  let startX: number | null = null;
  let startY = 0;
  let dragging = false;
  let moved = false;
  let lastX = 0;
  let lastT = 0;
  let speed = 0;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    lastT = e.timeStamp;
    speed = 0;
    dragging = false;
    moved = false;
  };
  const onMove = (e: PointerEvent) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!dragging) {
      if (Math.abs(dx) < 8) return;
      // Mostly downwards: the page is being scrolled, not the strip.
      if (Math.abs(dy) > Math.abs(dx)) {
        startX = null;
        return;
      }
      dragging = true;
    }
    const dt = e.timeStamp - lastT;
    if (dt > 0) speed = (e.clientX - lastX) / dt;
    lastX = e.clientX;
    lastT = e.timeStamp;
    strip()?.drag(dx);
  };
  const onUp = (e: PointerEvent) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    const s = strip();
    if (!s || !dragging) return;
    dragging = false;
    moved = true;
    // Far enough, or a quick flick, moves on; otherwise back where it was.
    const go = Math.abs(dx) > 50 || Math.abs(speed) > 0.4 ? -Math.sign(dx) : 0;
    s.release(go);
  };
  const onCancel = () => {
    if (startX === null) return;
    startX = null;
    if (dragging) strip()?.release(0);
    dragging = false;
  };
  // A drag that moved the strip is not also a click on what it ended over.
  const onClick = (e: MouseEvent) => {
    if (moved) {
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }
  };
  const onKey = (e: KeyboardEvent) => {
    const s = strip();
    if (!s || !active()) return;
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
    if (e.key === "ArrowRight") s.step(1);
    if (e.key === "ArrowLeft") s.step(-1);
  };
  const noDrag = (e: DragEvent) => e.preventDefault();

  area.addEventListener("wheel", onWheel, { passive: false });
  area.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  area.addEventListener("click", onClick, true);
  area.addEventListener("dragstart", noDrag);
  window.addEventListener("keydown", onKey);
  return () => {
    area.removeEventListener("wheel", onWheel);
    area.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    area.removeEventListener("click", onClick, true);
    area.removeEventListener("dragstart", noDrag);
    window.removeEventListener("keydown", onKey);
  };
}
