"use client";

import { useEffect, useRef, useState } from "react";
import { clamp } from "@/lib/math";

/** Drag-to-rotate turntable with inertia; idles with a slow auto-spin until grabbed. */
export function Spin({ id, frames, accent, model }: { id: string; frames: number; accent: string; model: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(0);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const box = boxRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d", { alpha: false })!;
    const imgs: HTMLImageElement[] = [];
    let done = 0;
    let frame = 0;
    let velocity = 0.18;
    let drag: { x: number; f: number; t: number; lx: number } | null = null;
    let raf = 0;
    let started = false;
    let drawn = -1;

    const tick = () => {
      if (!drag) {
        frame += velocity;
        if (Math.abs(velocity) > 0.18) velocity *= 0.95;
      }
      const i = ((Math.round(frame) % frames) + frames) % frames;
      const img = imgs[i];
      if (i !== drawn && img?.complete && img.naturalWidth) {
        if (canvas.width !== img.naturalWidth) {
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
        }
        ctx.drawImage(img, 0, 0);
        drawn = i;
      }
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || started) return;
        started = true;
        for (let i = 0; i < frames; i++) {
          const img = new Image();
          img.decoding = "async";
          img.src = `/spin/${id}/${String(i + 1).padStart(3, "0")}.jpg`;
          img.onload = () => {
            done++;
            if (done % 8 === 0 || done === frames) setLoaded(done / frames);
          };
          imgs[i] = img;
        }
        raf = requestAnimationFrame(tick);
      },
      { rootMargin: "800px" },
    );
    io.observe(box);

    const pxPerFrame = () => box.clientWidth / (0.9 * frames);
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, f: frame, t: performance.now(), lx: e.clientX };
      velocity = 0;
      box.setPointerCapture(e.pointerId);
      setTouched(true);
    };
    const moveHandler = (e: PointerEvent) => {
      if (!drag) return;
      const now = performance.now();
      frame = drag.f - (e.clientX - drag.x) / pxPerFrame();
      velocity = clamp(-(e.clientX - drag.lx) / pxPerFrame() / Math.max(1, (now - drag.t) / 16.7), -3, 3);
      drag.lx = e.clientX;
      drag.t = now;
    };
    const up = () => (drag = null);

    box.addEventListener("pointerdown", down);
    box.addEventListener("pointermove", moveHandler);
    box.addEventListener("pointerup", up);
    box.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointermove", moveHandler);
      box.removeEventListener("pointerup", up);
      box.removeEventListener("pointercancel", up);
    };
  }, [id, frames]);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4">
      <div
        ref={boxRef}
        className="relative aspect-video cursor-grab touch-pan-y select-none overflow-hidden rounded-3xl border border-paper/10 bg-black active:cursor-grabbing"
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        {loaded < 1 && (
          <div className="absolute bottom-0 left-0 h-[2px]" style={{ width: `${loaded * 100}%`, background: accent }} />
        )}
        <div className="spec pointer-events-none absolute left-4 top-4 !text-[9.5px] text-paper/70 md:left-6 md:top-6">
          360° · {model}
        </div>
        <div
          className="spec pointer-events-none absolute inset-x-0 bottom-4 flex items-center justify-center gap-2 !text-[10px] text-paper transition-opacity md:bottom-6"
          style={{ opacity: touched ? 0 : 1 }}
        >
          <span aria-hidden>⟵</span> Drag to spin it <span aria-hidden>⟶</span>
        </div>
      </div>
    </div>
  );
}
