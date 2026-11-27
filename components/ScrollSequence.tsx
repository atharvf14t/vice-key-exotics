"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getLenis } from "@/lib/lenis";
import { clamp, smoothstep } from "@/lib/math";
import { sequences, type Variant } from "@/lib/sequences";

export type SequenceApi = {
  /** Stage position: integers are the held stages, fractions are moves between them. */
  pos: number;
  /** Position used to drive overlay text (lags slightly during autoplay). */
  text: number;
  play: () => void;
  playing: boolean;
};

type Segment = { kind: "hold" | "move"; k: number; len: number };
type Frame = HTMLImageElement | null;

/** Stops first, then progressively finer strides so any scroll position has a nearby frame early. */
function loadOrder(frames: number, stops: number[]) {
  const seen = new Set(stops);
  const order = [...stops];
  for (const stride of [8, 4, 2, 1])
    for (let i = 0; i < frames; i += stride)
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
  return order;
}

export function ScrollSequence({
  id,
  chapter,
  hold,
  move,
  playFps = 18,
  overlay,
}: {
  id: string;
  chapter: string;
  hold: number[];
  move: number[];
  playFps?: number;
  overlay?: (api: SequenceApi) => ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pos, setPos] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [text, setText] = useState(0);
  const autoRef = useRef<{ f: number } | null>(null);
  const ctrlRef = useRef<{ start: () => void } | null>(null);

  const { segments, total } = useMemo(() => {
    const segs: Segment[] = [];
    hold.forEach((len, k) => {
      segs.push({ kind: "hold", k, len });
      if (k < move.length) segs.push({ kind: "move", k, len: move[k] });
    });
    return { segments: segs, total: segs.reduce((s, x) => s + x.len, 0) };
  }, [hold, move]);
  const lastStage = hold.length - 1;

  useEffect(() => {
    const seq = sequences[chapter];
    if (!seq) return;
    const section = sectionRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d", { alpha: false })!;

    let variant: Variant | null = null;
    let variantKey = "";
    let frames: Frame[] = [];
    let loading = false;
    let disposed = false;
    let target = 0;
    let shown = -1;
    let drawn = -1;
    let lastT = 0;
    let raf = 0;
    let inView = false;
    let top = 0;
    let unit = window.innerHeight;
    let height = 0;
    let curPos = -1;
    let lastReported = 0;
    let pendingStart = false;
    let lastDecode = -99;
    let lastTarget = 0;
    let curText = -1;

    const load = (v: Variant, arr: Frame[]) => {
      const order = loadOrder(v.frames, v.stops);
      let next = 0;
      let done = 0;
      const pump = () => {
        if (disposed || arr !== frames || next >= order.length) return;
        const idx = order[next++];
        const img = new Image();
        img.decoding = "async";
        const finish = (res: Frame) => {
          if (arr !== frames) return;
          arr[idx] = res;
          done++;
          if (done === v.frames || done - lastReported >= v.frames / 20) {
            lastReported = done;
            setLoaded(done / v.frames);
          }
          drawn = -1;
          pump();
        };
        img.onload = () => finish(img);
        img.onerror = () => finish(null);
        img.src = v.src.replace("{i}", String(idx + 1).padStart(4, "0"));
      };
      for (let i = 0; i < 6; i++) pump();
    };

    const pickVariant = () => {
      const key = window.innerWidth / window.innerHeight < 0.9 && seq.sm ? "sm" : seq.lg ? "lg" : "sm";
      if (key === variantKey) return;
      variantKey = key;
      variant = seq[key];
      frames = Array(variant.frames).fill(null);
      shown = -1;
      drawn = -1;
      if (loading) load(variant, frames);
    };

    const measure = () => {
      top = section.getBoundingClientRect().top + window.scrollY;
      unit = section.offsetHeight / (total + 1);
      height = section.offsetHeight;
    };

    const resize = () => {
      measure();
      pickVariant();
      const w = variant?.w ?? 1440;
      const h = variant?.h ?? 810;
      const ratio = Math.min(window.devicePixelRatio || 1, 1 / Math.max(canvas.clientWidth / w, canvas.clientHeight / h));
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      ctx.imageSmoothingQuality = "high";
      drawn = -1;
    };

    const startLoading = () => {
      if (!loading && variant) {
        loading = true;
        load(variant, frames);
      }
    };

    const posFromScroll = (u: number) => {
      let acc = 0;
      for (const s of segments) {
        if (u <= acc + s.len) return s.kind === "hold" ? s.k : s.k + smoothstep((u - acc) / s.len);
        acc += s.len;
      }
      return lastStage;
    };

    const frameForPos = (p: number) => {
      const stops = variant!.stops;
      const s = Math.min(Math.floor(p), stops.length - 2);
      return stops[s] + (stops[s + 1] - stops[s]) * (p - s);
    };

    const posForFrame = (f: number) => {
      const stops = variant!.stops;
      let i = 0;
      while (i < stops.length - 2 && f >= stops[i + 1]) i++;
      return Math.min(lastStage, i + (f - stops[i]) / Math.max(1, stops[i + 1] - stops[i]));
    };

    /** Inverse of posFromScroll: scroll units for a given stage position. */
    const scrollForPos = (p: number) => {
      const k = Math.min(Math.floor(p), lastStage);
      let acc = 0;
      for (const s of segments) {
        if (s.kind === "hold" && s.k === k && p === k) return acc + 0.5 * s.len;
        if (s.kind === "move" && s.k === k) {
          const r = p - k;
          let lo = 0;
          let hi = 1;
          for (let i = 0; i < 24; i++) {
            const mid = (lo + hi) / 2;
            if (smoothstep(mid) < r) lo = mid;
            else hi = mid;
          }
          return acc + s.len * lo;
        }
        acc += s.len;
      }
      return total;
    };

    const syncFromScroll = () => {
      if (!variant) return;
      const p = posFromScroll(clamp((window.scrollY - top) / unit, 0, total));
      if (Math.abs(p - curPos) > 0.003) {
        curPos = p;
        setPos(p);
      }
      target = frameForPos(p);
    };

    const reportText = (t: number) => {
      if (Math.abs(t - curText) > 0.003) {
        curText = t;
        setText(t);
      }
    };

    const nearestLoaded = (i: number) => {
      if (frames[i]) return frames[i];
      for (let d = 1; d < frames.length; d++) {
        if (frames[i - d]) return frames[i - d];
        if (frames[i + d]) return frames[i + d];
      }
      return null;
    };

    const draw = (img: HTMLImageElement) => {
      const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.globalAlpha = 1;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    };

    const decodeAhead = (center: number) => {
      if (Math.abs(center - lastDecode) < 3) return;
      lastDecode = center;
      const dir = target >= lastTarget ? 1 : -1;
      for (let s = -6; s <= 18; s++) frames[center + s * dir]?.decode().catch(() => {});
    };

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = lastT ? Math.min(64, t - lastT) : 16.7;
      lastT = t;
      const sy = window.scrollY;
      const vh = window.innerHeight;
      const visible = sy + vh > top && sy < top + height;
      if (visible !== inView) {
        inView = visible;
        drawn = -1;
      }
      if (!loading && sy + 2.5 * vh > top && sy < top + height + 1.5 * vh) startLoading();
      if (pendingStart && variant) {
        pendingStart = false;
        const f = Math.round(Math.max(0, shown));
        autoRef.current = { f: f >= variant.frames - 2 ? 0 : f };
      }
      if (!variant || (!inView && !autoRef.current)) return;

      const auto = autoRef.current;
      if (auto) {
        auto.f = Math.min(variant.frames - 1, auto.f + (dt / 1000) * playFps);
        target = shown = auto.f;
        const p = posForFrame(auto.f);
        if (Math.abs(p - curPos) > 0.0015) {
          curPos = p;
          setPos(p);
        }
        const k = Math.floor(p);
        const frac = p - k;
        reportText(frac < 0.7 ? k : k + smoothstep((frac - 0.7) / 0.3));
        const y = top + scrollForPos(p) * unit;
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
        if (auto.f >= variant.frames - 1) {
          autoRef.current = null;
          setPlaying(false);
        }
      } else {
        syncFromScroll();
        reportText(curPos);
      }

      if (shown < 0) shown = target;
      shown += (target - shown) * (1 - Math.exp(-dt / 28));
      if (Math.abs(target - shown) < 0.002) shown = target;
      const f = clamp(shown, 0, variant.frames - 1);
      decodeAhead(Math.round(target));
      lastTarget = target;

      const rounded = Math.round(f);
      if (rounded === drawn) return;
      const base = Math.floor(f);
      const img = nearestLoaded(base);
      if (!img) return;
      drawn = rounded;
      draw(f - base > 0.5 && base + 1 < variant.frames && frames[base + 1] ? frames[base + 1]! : img);
    };

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && startLoading()),
      { rootMargin: "150% 0px 150% 0px" },
    );
    io.observe(section);
    resize();
    syncFromScroll();

    const params = new URLSearchParams(location.search);
    const deepLink = parseFloat(params.get("p") ?? "");
    if (!Number.isNaN(deepLink) && (params.get("ch") ?? "hero") === chapter) {
      const y = top + deepLink * total * unit;
      getLenis()?.scrollTo(y, { immediate: true });
      window.scrollTo(0, y);
      syncFromScroll();
      shown = target;
    }

    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onResize = () => {
      // Ignore mobile URL-bar height jitter.
      if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 120) return;
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      resize();
    };
    window.addEventListener("resize", onResize);
    const remeasure = () => !disposed && measure();
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    document.fonts?.ready.then(remeasure);
    window.addEventListener("load", remeasure);

    ctrlRef.current = {
      start: () => {
        if (!variant) {
          pendingStart = true;
          return;
        }
        const f = Math.round(Math.max(0, shown));
        autoRef.current = { f: f >= variant.frames - 2 ? 0 : f };
      },
    };
    raf = requestAnimationFrame(tick);

    return () => {
      ctrlRef.current = null;
      autoRef.current = null;
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", remeasure);
      ro.disconnect();
    };
  }, [chapter, segments, total, lastStage, playFps]);

  const play = () => {
    if (!ctrlRef.current) return;
    ctrlRef.current.start();
    setPlaying(true);
    const startedAt = performance.now();
    const takeOver = (e: Event) => {
      if (e.type === "wheel" && (performance.now() - startedAt < 900 || Math.abs((e as WheelEvent).deltaY) < 6)) return;
      autoRef.current = null;
      setPlaying(false);
      window.removeEventListener("wheel", takeOver);
      window.removeEventListener("touchstart", takeOver);
      window.removeEventListener("keydown", takeOver);
    };
    setTimeout(() => {
      window.addEventListener("wheel", takeOver, { passive: true });
      window.addEventListener("touchstart", takeOver, { passive: true });
      window.addEventListener("keydown", takeOver);
    }, 0);
  };

  return (
    <section id={id} ref={sectionRef} style={{ height: `${(total + 1) * 100}vh` }} className="relative">
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-ink">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        {overlay?.({ pos, text: playing ? text : pos, play, playing })}
        {loaded > 0 && loaded < 1 && (
          <div className="spec absolute right-5 top-[max(4.8rem,calc(env(safe-area-inset-top)+4rem))] z-10 !text-[9px] text-paper/40 md:right-10 md:top-24">
            {Math.round(loaded * 100)}%
          </div>
        )}
        {playing && (
          <div className="spec pointer-events-none absolute left-1/2 top-[max(4.8rem,calc(env(safe-area-inset-top)+4rem))] z-20 -translate-x-1/2 !text-[9px] text-paper/60">
            Touch or scroll to take over
          </div>
        )}
      </div>
    </section>
  );
}

/** Absolute scroll offset for `stage` of a sequence section, `r` of the way into that stage's hold. */
export function stageScrollTop(id: string, hold: number[], move: number[], stage: number, r = 0.3) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const total = hold.reduce((a, b) => a + b, 0) + move.reduce((a, b) => a + b, 0);
  const unit = el.offsetHeight / (total + 1);
  let acc = 0;
  for (let i = 0; i < stage; i++) acc += hold[i] + move[i];
  return el.offsetTop + unit * (acc + hold[stage] * r);
}
