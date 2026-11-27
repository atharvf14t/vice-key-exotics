"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { getCar, money, type CarId } from "@/lib/fleet";
import { glideTo } from "@/lib/lenis";
import { clamp, lerp, near, ramp } from "@/lib/math";
import { SeatBooking } from "./Booking";
import { ScrollSequence, stageScrollTop, type SequenceApi } from "./ScrollSequence";
import { PlayButton } from "./ui";

type FobAction = "lock" | "unlock" | "trunk";

const fobButtons: Record<CarId, { a: FobAction; x: number; y: number; label: string }[]> = {
  aventador: [
    { a: "lock", x: 66, y: 18, label: "Lock" },
    { a: "trunk", x: 64, y: 33, label: "Frunk" },
    { a: "unlock", x: 61, y: 46, label: "Unlock" },
  ],
  ferrari: [{ a: "unlock", x: 50, y: 42, label: "Unlock" }],
  cullinan: [
    { a: "unlock", x: 53, y: 16, label: "Unlock" },
    { a: "lock", x: 53, y: 32, label: "Lock" },
    { a: "trunk", x: 53, y: 48, label: "Tailgate" },
  ],
  mclaren: [
    { a: "lock", x: 38, y: 15, label: "Lock" },
    { a: "unlock", x: 49, y: 38, label: "Unlock" },
    { a: "trunk", x: 60, y: 60, label: "Frunk" },
  ],
};

const trunkMessage: Record<CarId, string> = {
  aventador: "Frunk pops: room for a carry-on and a weekend bag.",
  ferrari: "",
  cullinan: "Two-piece tailgate opens: room for the whole weekend.",
  mclaren: "Frunk pops: a carry-on and a weekend bag up front.",
};

const engineLabel: Record<CarId, string> = {
  aventador: "6.5L V12",
  ferrari: "Twin-turbo V6 hybrid",
  cullinan: "6.75L twin-turbo V12",
  mclaren: "4.0L twin-turbo V8",
};

const carHold = [1.2, 0.7, 0.6, 0.6, 1.9];
const carMove = [1.7, 1.7, 1.3, 1.3];

const timing: Record<CarId, { hold: number[]; move: number[] }> = {
  aventador: { hold: carHold, move: carMove },
  ferrari: { hold: carHold, move: carMove },
  cullinan: { hold: carHold, move: carMove },
  mclaren: { hold: [1.2, 0.7, 0.7, 1.9], move: [1.7, 1.4, 1.4] },
};

type Caption = { e: string; t: ReactNode; d?: string };

const copy: Record<CarId, { open: ReactNode; sub: string; caps: Caption[]; seat: Caption }> = {
  aventador: {
    open: (
      <>
        The bull <em>wakes up.</em>
      </>
    ),
    sub: "Tap unlock, or just scroll.",
    caps: [
      { e: "Scissor doors", t: "Straight up.", d: "The entrance Ocean Drive stops to watch." },
      { e: "Walk around it", t: "Every angle is the good side.", d: "Y-shaped lights, carbon everywhere, V12 behind your head." },
      { e: "Driver's side", t: "Hexagons everywhere.", d: "Alcantara, carbon fibre and a row of fighter-jet toggle switches." },
    ],
    seat: {
      e: "Your seat",
      t: (
        <>
          Flip the cover. <em>Press start.</em>
        </>
      ),
    },
  },
  ferrari: {
    open: (
      <>
        Sunset, <em>in red.</em>
      </>
    ),
    sub: "Press the shield, or just scroll.",
    caps: [
      { e: "Unlocked", t: "Golden hour, door open.", d: "Parked over Biscayne Bay with the whole skyline behind it." },
      { e: "Walk around it", t: "Built to be looked at.", d: "819 hp of hybrid V6, shaped in the wind tunnel." },
      { e: "Driver's side", t: "Built around you.", d: "Engine start on the wheel. Manettino under your right thumb." },
    ],
    seat: {
      e: "Your seat",
      t: (
        <>
          The causeway <em>is yours.</em>
        </>
      ),
    },
  },
  cullinan: {
    open: (
      <>
        Arrive <em>quietly.</em>
      </>
    ),
    sub: "Tap unlock, or just scroll.",
    caps: [
      { e: "Coach doors", t: "They open the other way.", d: "Rear-hinged, so you step in instead of climbing in." },
      { e: "Walk around it", t: "Nothing else looks like it.", d: "Pantheon grille, Spirit of Ecstasy, 22-inch wheels." },
      { e: "Inside", t: "Lambswool underfoot.", d: "Seashell leather, open-pore wood, lounge seats in the back." },
    ],
    seat: {
      e: "Look up",
      t: (
        <>
          A sky <em>of your own.</em>
        </>
      ),
    },
  },
  mclaren: {
    open: (
      <>
        Papaya, <em>after dark.</em>
      </>
    ),
    sub: "Tap unlock, or just scroll.",
    caps: [
      { e: "Dihedral doors", t: "Up and out.", d: "Hinged at the roof. Every valet on Lincoln Road turns around." },
      { e: "Driver's side", t: "Nothing on the wheel.", d: "Just the wheel. The gauges ride on the column and move with you." },
    ],
    seat: {
      e: "Your seat",
      t: (
        <>
          Miami Beach, <em>dead ahead.</em>
        </>
      ),
    },
  },
};

function FobButtons({ id, accent, onPress }: { id: CarId; accent: string; onPress: (a: FobAction) => void }) {
  return (
    <>
      {fobButtons[id].map((b) => (
        <button
          key={b.a}
          onClick={() => onPress(b.a)}
          aria-label={`${b.label} button`}
          className="group absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
          style={{ left: `${b.x}%`, top: `${b.y}%` }}
        >
          <span
            className="pulse absolute inset-1.5 rounded-full border-2"
            style={{ borderColor: b.a === "unlock" ? accent : "rgba(255,255,255,.45)" }}
          />
          <span className="spec pointer-events-none absolute left-full ml-2 whitespace-nowrap rounded-full bg-night/80 px-2 py-0.5 !text-[8.5px] text-paper opacity-0 transition group-hover:opacity-100 md:opacity-0">
            {b.label}
          </span>
        </button>
      ))}
    </>
  );
}

/** The key fob: tilts flat as you scroll, flashes on unlock, then flies off to the top-left. */
function KeyFob({ id, pos, accent, onPress }: { id: CarId; pos: number; accent: string; onPress: (a: FobAction) => void }) {
  const settle = ramp(pos, 0, 0.16);
  const flash = clamp(1 - Math.abs(pos - 0.2) / 0.06);
  const fly = ramp(pos, 0.26, 0.55);
  if (fly >= 0.999) return null;
  const interactive = pos < 0.06;
  const scale = lerp(lerp(0.95, 1.05, settle) - 0.05 * flash, 0.25, fly);
  const car = getCar(id);

  return (
    <div
      className="absolute left-[70%] top-[39%] z-20 md:left-[80%] md:top-[31%]"
      style={{
        transform: `translate(-50%,-50%) translate(${lerp(0, -62, fly)}vw, ${lerp(0, -20, fly)}vh) scale(${scale})`,
        opacity: 1 - ramp(pos, 0.42, 0.55),
        pointerEvents: interactive ? "auto" : "none",
      }}
    >
      <div
        className="relative"
        style={{ transform: `perspective(900px) rotateY(${lerp(-24, 0, settle)}deg) rotateZ(${lerp(-10, -6, settle)}deg)` }}
      >
        <img
          src={`/img/keys/${id}.webp`}
          alt={`${car.make} ${car.model} key`}
          className="h-auto w-[min(40vw,165px)] drop-shadow-[0_30px_40px_rgba(0,0,0,.65)] md:w-[220px]"
        />
        {interactive && <FobButtons id={id} accent={accent} onPress={onPress} />}
      </div>
      {interactive && (
        <div className="spec over pointer-events-none mt-2 text-center !text-[9px] text-paper/85">
          {id === "ferrari" ? "Press the shield" : "Tap unlock"}
        </div>
      )}
      {flash > 0.01 && (
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
          style={{
            width: 90 + 130 * flash,
            height: 90 + 130 * flash,
            borderColor: accent,
            opacity: 0.8 * flash,
            boxShadow: `0 0 40px ${accent}`,
          }}
        />
      )}
    </div>
  );
}

function UnlockedChip({ pos, model, accent, onLock }: { pos: number; model: string; accent: string; onLock: () => void }) {
  const o = ramp(pos, 0.4, 0.6);
  if (o <= 0.001) return null;
  return (
    <div
      className="absolute left-5 top-[max(5.2rem,calc(env(safe-area-inset-top)+4.6rem))] z-10 md:left-10 md:top-24"
      style={{ opacity: o, pointerEvents: o > 0.6 ? "auto" : "none" }}
    >
      <button
        onClick={onLock}
        title="Lock it: the doors close"
        className="flex items-center gap-2.5 rounded-full border border-paper/15 bg-night/55 py-1.5 pl-1.5 pr-4 backdrop-blur-md transition hover:border-paper/50"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full text-night" style={{ background: accent }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 7.5-2" />
          </svg>
        </span>
        <span className="spec !text-[9.5px] text-paper">Unlocked · {model}</span>
        <span className="spec ml-1 !text-[8.5px] text-paper/50">· lock</span>
      </button>
    </div>
  );
}

function Toast({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[max(9rem,calc(env(safe-area-inset-top)+8.4rem))] z-30 flex justify-center md:top-28">
      <div className="spec rounded-full border border-paper/20 bg-night/80 px-4 py-2 !text-[10px] text-paper backdrop-blur-md">
        {msg}
      </div>
    </div>
  );
}

function Captions({ text, caps, accent }: { text: number; caps: (Caption | null)[]; accent: string }) {
  const shade = caps.reduce((m, c, i) => (c ? Math.max(m, near(text, i)) : m), 0);
  return (
    <>
      {shade > 0.001 && (
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent md:bg-gradient-to-tr md:from-black/70 md:via-black/5"
          style={{ opacity: shade }}
        />
      )}
      {caps.map((c, i) => {
        if (!c) return null;
        const o = near(text, i);
        if (o <= 0.001) return null;
        return (
          <div
            key={i}
            className="over pointer-events-none absolute inset-x-0 bottom-[max(7.5rem,calc(env(safe-area-inset-bottom)+7rem))] z-10 px-6 text-center md:bottom-[13%] md:left-12 md:right-auto md:max-w-[640px] md:px-0 md:text-left"
            style={{ opacity: o, transform: `translateY(${(1 - o) * 16}px)` }}
          >
            {c.e && (
              <div className="spec" style={{ color: accent }}>
                {c.e}
              </div>
            )}
            <h3 className="display mt-2 text-[44px] md:text-[78px]">{c.t}</h3>
            {c.d && (
              <p className="mx-auto mt-3 max-w-[40ch] text-[15px] leading-relaxed text-paper/85 md:mx-0 md:text-[17px]">
                {c.d}
              </p>
            )}
          </div>
        );
      })}
    </>
  );
}

function Tach({ accent }: { accent: string }) {
  return (
    <svg
      width="190"
      height="104"
      viewBox="0 0 190 104"
      className="pointer-events-none mt-1 h-[62px] w-[114px] md:h-[78px] md:w-[142px]"
      aria-hidden
    >
      <path d="M15 98 A80 80 0 0 1 175 98" fill="none" stroke="#ffffff22" strokeWidth="8" strokeLinecap="round" />
      <path
        className="tach-arc"
        d="M15 98 A80 80 0 0 1 175 98"
        fill="none"
        stroke={accent}
        strokeWidth="8"
        strokeLinecap="round"
        pathLength={100}
      />
      <g className="tach-needle" style={{ transformOrigin: "95px 98px" }}>
        <line x1="95" y1="98" x2="95" y2="28" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="95" cy="98" r="6" fill="#fff" />
    </svg>
  );
}

/** Push-to-start button. The Aventador hides it under a flip-up red cover, like the real car. */
function EngineStart({ id, accent, o, chapterId }: { id: CarId; accent: string; o: number; chapterId: string }) {
  const [uncovered, setUncovered] = useState(id !== "aventador");
  const [running, setRunning] = useState(false);
  const [revs, setRevs] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (o < 0.05 && running) {
      setRunning(false);
      audio.current?.pause();
    }
  }, [o, running]);

  const press = () => {
    if (!uncovered) return setUncovered(true);
    if (running) {
      setRunning(false);
      audio.current?.pause();
      return;
    }
    setRunning(true);
    setRevs((n) => n + 1);
    try {
      audio.current ??= new Audio(`/audio/${id}.mp3`);
      audio.current.currentTime = 0;
      audio.current.volume = id === "cullinan" ? 0.55 : 0.9;
      audio.current.play().catch(() => {});
    } catch {}
    try {
      navigator.vibrate?.([25, 40, 70]);
    } catch {}
    const canvas = document.querySelector(`#${chapterId} canvas`);
    if (canvas) {
      canvas.classList.remove("shake");
      void (canvas as HTMLElement).offsetWidth;
      canvas.classList.add("shake");
    }
  };

  return (
    <div
      className="absolute left-1/2 top-[31%] z-20 flex -translate-x-1/2 flex-col items-center md:left-[24%] md:top-[30%]"
      style={{ opacity: o, pointerEvents: o > 0.6 ? "auto" : "none" }}
    >
      <div className="relative" style={{ perspective: 400 }}>
        <button
          onClick={press}
          aria-pressed={running}
          className="relative grid h-[88px] w-[88px] place-items-center rounded-full border-[3px] text-center transition active:scale-95 md:h-[104px] md:w-[104px]"
          style={{
            borderColor: running ? accent : "rgba(255,255,255,.35)",
            background: running ? `radial-gradient(circle, ${accent}55, #0008 70%)` : "radial-gradient(circle,#2a2a30,#0b0b0e 72%)",
            boxShadow: running ? `0 0 40px ${accent}aa, inset 0 0 18px ${accent}66` : "0 10px 30px #000a, inset 0 2px 6px #fff2",
          }}
        >
          <span className="spec !text-[10px] leading-tight text-paper">
            Engine
            <br />
            {running ? "on" : "start"}
          </span>
          {!running && uncovered && (
            <span className="pulse absolute -inset-2 rounded-full border-2" style={{ borderColor: accent }} />
          )}
        </button>
        {id === "aventador" && (
          <button
            onClick={() => setUncovered(true)}
            aria-label="Flip up the red start cover"
            className="absolute inset-0 origin-top rounded-[14px] border border-red-300/40 transition-transform duration-500"
            style={{
              background: "linear-gradient(180deg,#ff4d4d,#b30000)",
              transform: uncovered ? "rotateX(115deg)" : "rotateX(0deg)",
              boxShadow: "inset 0 2px 8px #fff6, 0 10px 24px #000b",
              pointerEvents: uncovered ? "none" : "auto",
            }}
          >
            <span className="spec !text-[9px] text-white/90">Flip</span>
          </button>
        )}
      </div>
      <div className="spec over mt-3 !text-[9.5px] text-paper/80">
        {running ? engineLabel[id] : id !== "aventador" || uncovered ? "Push to start · sound on" : "Flip the cover"}
      </div>
      {running && <Tach key={revs} accent={accent} />}
    </div>
  );
}

function StageRail({
  pos,
  n,
  play,
  playing,
  label,
  accent,
}: {
  pos: number;
  n: number;
  play: () => void;
  playing: boolean;
  label: string;
  accent: string;
}) {
  return (
    <div className="pointer-events-none absolute right-5 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-end gap-2 md:right-10 md:flex">
      {Array.from({ length: n }, (_, i) => {
        const a = clamp(1 - 1.4 * Math.abs(pos - i));
        return (
          <div
            key={i}
            className="h-[2px] rounded"
            style={{ width: 10 + 18 * a, opacity: 0.25 + 0.75 * a, background: a > 0.5 ? accent : "var(--paper)" }}
          />
        );
      })}
      {!playing && pos > 0.2 && pos < n - 1.2 && (
        <button
          onClick={play}
          className="spec pointer-events-auto mt-3 !text-[9px] text-paper/60 transition hover:text-pink"
        >
          ▶ {label}
        </button>
      )}
    </div>
  );
}

function ChapterOverlay({ id, api }: { id: CarId; api: SequenceApi }) {
  const { pos, text, play, playing } = api;
  const car = getCar(id);
  const c = copy[id];
  const { hold, move } = timing[id];
  const last = hold.length - 1;
  const intro = near(text, 0);
  const seat = near(text, last);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const onFob = (a: FobAction) => {
    try {
      navigator.vibrate?.(15);
    } catch {}
    if (a === "unlock") glideTo(stageScrollTop(id, hold, move, 1, 0.35), 2.8);
    else if (a === "lock") setToast(pos > 0.5 ? "Locked" : "Locked · lights blink twice");
    else setToast(trunkMessage[id]);
  };

  return (
    <>
      {intro > 0.001 && (
        <>
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-black/0 to-black/55 md:bg-gradient-to-r md:from-black/75 md:via-black/15 md:to-transparent"
            style={{ opacity: intro }}
          />
          <div
            className="over absolute inset-x-0 top-[max(6rem,calc(env(safe-area-inset-top)+5.2rem))] z-10 px-6 text-center md:inset-x-auto md:left-12 md:top-[22%] md:max-w-[560px] md:px-0 md:text-left"
            style={{ opacity: intro, transform: `translateY(${-(1 - intro) * 18}px)`, pointerEvents: intro > 0.5 ? "auto" : "none" }}
          >
            <div className="spec" style={{ color: car.accent }}>
              {car.make} · {car.spot}
            </div>
            <h2 className="display mt-3 text-[52px] md:text-[96px]">{c.open}</h2>
            <div className="display mt-2 text-[22px] text-paper/80 md:text-[30px]">
              {car.model} <span className="text-paper/45">· {car.color}</span>
            </div>
            <div className="mt-5 hidden gap-6 md:flex">
              {[
                [`${car.hp}`, "hp"],
                [car.zeroSixty, "0–60"],
                [money(car.day), "per day"],
              ].map(([v, k]) => (
                <div key={k}>
                  <div className="num text-[26px] font-semibold">{v}</div>
                  <div className="spec !text-[9px] text-mist">{k}</div>
                </div>
              ))}
            </div>
            <div className="mt-6 hidden md:block">
              <PlayButton onClick={play} label="Watch it unlock" />
            </div>
          </div>
          <div
            className="spec pulse pointer-events-none absolute inset-x-0 bottom-[max(2rem,env(safe-area-inset-bottom))] z-10 text-center !text-[9.5px] text-paper/70"
            style={{ opacity: intro }}
          >
            {c.sub}
          </div>
          <div
            className="absolute inset-x-0 bottom-[max(4.2rem,calc(env(safe-area-inset-bottom)+3.6rem))] z-10 flex justify-center md:hidden"
            style={{ opacity: intro, pointerEvents: intro > 0.5 ? "auto" : "none" }}
          >
            <PlayButton onClick={play} label="Watch it unlock" />
          </div>
        </>
      )}

      <KeyFob id={id} pos={pos} accent={car.accent} onPress={onFob} />
      <UnlockedChip
        pos={pos}
        model={car.model}
        accent={car.accent}
        onLock={() => glideTo(stageScrollTop(id, hold, move, 0, 0.05), 2.4)}
      />
      <Toast msg={toast} />
      <Captions text={text} caps={[null, ...c.caps, null]} accent={car.accent} />

      {seat > 0.001 && (
        <>
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent md:bg-gradient-to-l md:from-black/70 md:via-black/10"
            style={{ opacity: seat }}
          />
          <div
            className="over pointer-events-none absolute inset-x-0 top-[max(8.5rem,calc(env(safe-area-inset-top)+8rem))] z-10 px-6 text-center md:inset-x-auto md:bottom-[14%] md:left-12 md:top-auto md:max-w-[560px] md:px-0 md:text-left"
            style={{ opacity: seat }}
          >
            <div className="spec" style={{ color: car.accent }}>
              {c.seat.e}
            </div>
            <h3 className="display mt-2 text-[40px] md:text-[72px]">{c.seat.t}</h3>
          </div>
          <EngineStart id={id} accent={car.accent} o={seat} chapterId={id} />
          <SeatBooking id={id} o={seat} />
        </>
      )}

      <StageRail pos={pos} n={hold.length} play={play} playing={playing} label="Watch it unlock" accent={car.accent} />
    </>
  );
}

export function CarChapter({ id }: { id: CarId }) {
  const { hold, move } = timing[id];
  return (
    <ScrollSequence
      id={id}
      chapter={id}
      hold={hold}
      move={move}
      playFps={14}
      overlay={(api) => <ChapterOverlay id={id} api={api} />}
    />
  );
}
