"use client";

import { cars, money } from "@/lib/fleet";
import { scrollToId } from "@/lib/lenis";
import { clamp, near } from "@/lib/math";
import { ScrollSequence, type SequenceApi } from "./ScrollSequence";
import { PlayButton } from "./ui";

function HeroOverlay({ api }: { api: SequenceApi }) {
  const { pos, text, play } = api;
  const intro = near(text, 0);
  const picker = near(text, 1);

  return (
    <>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/50 md:bg-gradient-to-r md:from-black/80 md:via-black/25 md:to-transparent" />
      {intro > 0.001 && (
        <div
          className="over absolute inset-x-0 top-[max(6.5rem,calc(env(safe-area-inset-top)+5.8rem))] z-10 px-6 text-center md:inset-x-auto md:left-12 md:top-auto md:bottom-[16%] md:max-w-[760px] md:px-0 md:text-left"
          style={{ opacity: intro, transform: `translateY(${-(1 - intro) * 20}px)`, pointerEvents: intro > 0.5 ? "auto" : "none" }}
        >
          <div className="spec text-aqua">Miami exotic rentals · delivered</div>
          <h1 className="display mt-4 text-[60px] md:text-[118px]">
            Pick a key. <em className="neon">Miami&apos;s</em> waiting.
          </h1>
          <p className="mx-auto mt-5 max-w-[44ch] text-[16px] leading-relaxed text-paper/80 md:mx-0 md:text-[18px]">
            Four real keys. Four cars that turn Ocean Drive around. Scroll each one from the key to the driver&apos;s
            seat, then book it right there.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
            <PlayButton onClick={play} label="Watch the keys" />
          </div>
        </div>
      )}
      {picker > 0.001 && (
        <div
          className="over absolute inset-x-0 bottom-[max(2.5rem,calc(env(safe-area-inset-bottom)+2rem))] z-10 px-5 md:bottom-[10%] md:px-12"
          style={{ opacity: picker, pointerEvents: picker > 0.6 ? "auto" : "none" }}
        >
          <div className="spec text-center text-aqua md:text-left">Which key?</div>
          <div className="mt-4 grid grid-cols-4 gap-1.5 md:max-w-[880px] md:gap-2.5">
            {cars.map((c) => (
              <button
                key={c.id}
                onClick={() => scrollToId(c.id)}
                className="group rounded-2xl border border-paper/15 bg-night/60 p-2 text-left backdrop-blur-md transition hover:border-paper/50 md:p-3.5"
              >
                <img
                  src={`/img/keys/${c.id}.webp`}
                  alt={`${c.make} ${c.model} key`}
                  className="mx-auto h-12 w-auto object-contain transition group-hover:scale-105 md:h-20"
                />
                <div className="spec mt-2 hidden !text-[9px] md:block" style={{ color: c.accent }}>
                  {c.make}
                </div>
                <div className="text-[12px] font-semibold leading-tight md:text-[15px]">{c.model}</div>
                <div className="hidden text-[12.5px] text-mist md:block">from {money(c.day)}/day</div>
              </button>
            ))}
          </div>
        </div>
      )}
      <div
        className="spec pulse pointer-events-none absolute inset-x-0 bottom-[max(1.2rem,env(safe-area-inset-bottom))] z-10 text-center !text-[9px] text-paper/60"
        style={{ opacity: clamp(1 - 3 * pos) }}
      >
        Scroll
      </div>
    </>
  );
}

const heroHold = [1.1, 1.2];
const heroMove = [2.2];

export function Hero() {
  return (
    <ScrollSequence
      id="top"
      chapter="tray"
      hold={heroHold}
      move={heroMove}
      playFps={12}
      overlay={(api) => <HeroOverlay api={api} />}
    />
  );
}
