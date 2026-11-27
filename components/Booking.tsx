"use client";

import { useEffect, useState } from "react";
import { openBooking, setBooking, useBooking } from "@/lib/booking-store";
import { addons, cars, deliveries, durations, getCar, money, quote, type CarId } from "@/lib/fleet";

function Picker({
  items,
  value,
  onPick,
  accent,
}: {
  items: { id: string; label: string }[];
  value: string;
  onPick: (id: string) => void;
  accent: string;
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            onClick={() => onPick(item.id)}
            className={`rounded-xl border px-2 py-2.5 text-[12.5px] font-medium transition ${active ? "text-night" : "border-paper/15 text-paper/80 hover:border-paper/40"}`}
            style={active ? { background: accent, borderColor: accent } : undefined}
            aria-pressed={active}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span>{k}</span>
      <span className="num">{v}</span>
    </div>
  );
}

export function BookingSheet() {
  const b = useBooking();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("12:00");
  const [hours, setHours] = useState(4);
  const [sent, setSent] = useState(false);
  const car = getCar(b.car);
  const q = quote(b.car, b.dur, b.del, b.addons, hours);

  useEffect(() => {
    if (!b.open) return;
    setSent(false);
    if (!date) setDate(new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setBooking({ open: false });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [b.open, date]);

  if (!b.open) return null;

  const close = () => setBooking({ open: false });
  const toggleAddon = (id: string) =>
    setBooking({ addons: b.addons.includes(id) ? b.addons.filter((a) => a !== id) : [...b.addons, id] });

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center"
      onClick={close}
      data-lenis-prevent
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Reserve the ${car.make} ${car.model}`}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92svh] w-full overflow-y-auto rounded-t-3xl border border-paper/15 bg-slate p-6 md:max-w-[560px] md:rounded-3xl md:p-8"
      >
        {sent ? (
          <div className="py-8 text-center">
            <div className="spec" style={{ color: car.accent }}>
              Request received
            </div>
            <div className="display mt-3 text-[40px]">See you in Miami.</div>
            <p className="mx-auto mt-3 max-w-[36ch] text-paper/75">
              The {car.model} is on hold for{" "}
              {new Date(date + "T12:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}.
              A concierge texts you within 10 minutes to confirm.
            </p>
            <p className="spec mt-6 !text-[9px] text-mist">Demo site: nothing was sent.</p>
            <button
              onClick={close}
              className="mt-6 rounded-full border border-paper/25 px-6 py-3 text-[14px] hover:border-paper/60"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="spec !text-[10px] text-mist">Reserve</div>
                <div className="display mt-1 text-[34px]">
                  {car.make} <em>{car.model}</em>
                </div>
              </div>
              <button
                onClick={close}
                aria-label="Close"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-paper/20 text-paper/70 hover:text-paper"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 flex gap-1.5 overflow-x-auto">
              {cars.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setBooking({ car: c.id })}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] transition ${c.id === b.car ? "text-night" : "border-paper/15 text-paper/70"}`}
                  style={c.id === b.car ? { background: c.accent, borderColor: c.accent } : undefined}
                >
                  {c.model}
                </button>
              ))}
            </div>

            <label className="spec mb-2 mt-6 block !text-[9.5px] text-mist">How long</label>
            <Picker items={durations} value={b.dur} onPick={(dur) => setBooking({ dur })} accent={car.accent} />

            <div className="mt-5 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="spec mb-2 block !text-[9.5px] text-mist">Start date</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-paper/15 bg-night px-3 py-3 text-[15px] text-paper"
                />
              </label>
              <label className="block">
                <span className="spec mb-2 block !text-[9.5px] text-mist">Hand-off time</span>
                <input
                  type="time"
                  value={time}
                  step={1800}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-xl border border-paper/15 bg-night px-3 py-3 text-[15px] text-paper"
                />
              </label>
            </div>

            <div className="spec mb-2 mt-5 !text-[9.5px] text-mist">Where should we bring it?</div>
            <div className="grid gap-1.5 md:grid-cols-3">
              {deliveries.map((d) => {
                const active = d.id === b.del;
                return (
                  <button
                    key={d.id}
                    onClick={() => setBooking({ del: d.id })}
                    aria-pressed={active}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${active ? "bg-paper/[.06]" : "border-paper/15 hover:border-paper/40"}`}
                    style={active ? { borderColor: car.accent } : undefined}
                  >
                    <div className="text-[13.5px] font-medium">
                      {d.label} <span className="text-mist">{d.fee ? `· ${money(d.fee)}` : "· free"}</span>
                    </div>
                    <div className="text-[11.5px] text-mist">{d.note}</div>
                  </button>
                );
              })}
            </div>

            <div className="spec mb-2 mt-5 !text-[9.5px] text-mist">Make it a moment</div>
            <div className="grid gap-1.5">
              {addons.map((a) => {
                const active = b.addons.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${active ? "bg-paper/[.06]" : "border-paper/15"}`}
                    style={active ? { borderColor: car.accent } : undefined}
                  >
                    <label className="flex flex-1 cursor-pointer items-center gap-3 text-[14px]">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleAddon(a.id)}
                        className="h-4 w-4"
                        style={{ accentColor: car.accent }}
                      />
                      {a.label}
                      <span className="text-mist">
                        {money(a.fee)}
                        {a.hours ? "/hr" : ""}
                      </span>
                    </label>
                    {a.hours && active && (
                      <div className="flex items-center gap-2 text-[13px]">
                        <button
                          onClick={() => setHours(Math.max(2, hours - 1))}
                          className="h-7 w-7 rounded-full border border-paper/20"
                          aria-label="Fewer hours"
                        >
                          −
                        </button>
                        <span className="num w-10 text-center">{hours} hr</span>
                        <button
                          onClick={() => setHours(Math.min(12, hours + 1))}
                          className="h-7 w-7 rounded-full border border-paper/20"
                          aria-label="More hours"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 space-y-1.5 border-t border-paper/10 pt-5 text-[14px] text-paper/75">
              <Row k={`${durations.find((d) => d.id === b.dur)!.label} · ${q.miles} mi included`} v={money(q.rent)} />
              {q.delivery > 0 && <Row k="MIA delivery" v={money(q.delivery)} />}
              {q.extras > 0 && <Row k="Extras" v={money(q.extras)} />}
              <Row k="Tax" v={money(q.tax)} />
              <div className="flex items-baseline justify-between pt-2 text-paper">
                <span className="font-semibold">Total</span>
                <span className="num display text-[34px]">{money(q.total)}</span>
              </div>
              <div className="text-[12.5px] text-mist">
                + {money(q.deposit)} refundable deposit, held on your card, released 48 hrs after return. 25+ with a
                valid license.
              </div>
            </div>

            <button
              onClick={() => setSent(true)}
              className="mt-6 w-full rounded-full py-4 text-[16px] font-semibold text-night transition hover:brightness-110"
              style={{ background: car.accent }}
            >
              Request the {car.model}
            </button>
            <p className="spec mt-3 text-center !text-[9px] text-mist">Demo · no payment is taken</p>
          </>
        )}
      </div>
    </div>
  );
}

export function SeatBooking({ id, o }: { id: CarId; o: number }) {
  useBooking();
  const [dur, setDur] = useState("1d");
  const car = getCar(id);
  const q = quote(id, dur, "hotel", []);

  return (
    <div
      className="absolute inset-x-3 bottom-[max(5.2rem,calc(env(safe-area-inset-bottom)+4.6rem))] z-20 md:inset-x-auto md:bottom-auto md:right-10 md:top-1/2 md:w-[380px] md:-translate-y-1/2"
      style={{ opacity: o, transform: `translateY(${(1 - o) * 24}px)`, pointerEvents: o > 0.6 ? "auto" : "none" }}
    >
      <div className="rounded-3xl border border-paper/15 bg-night/70 p-5 shadow-2xl backdrop-blur-xl md:p-6">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="spec !text-[9.5px]" style={{ color: car.accent }}>
              {car.make}
            </div>
            <div className="display text-[28px] md:text-[34px]">{car.model}</div>
          </div>
          <div className="text-right">
            <div className="num text-[22px] font-semibold">{money(q.perDay)}</div>
            <div className="spec !text-[9px] text-mist">{dur === "4h" ? "for 4 hrs" : "per day"}</div>
          </div>
        </div>
        <div className="spec mb-2 mt-4 !text-[9px] text-mist">How long?</div>
        <Picker items={durations} value={dur} onPick={setDur} accent={car.accent} />
        <div className="mt-4 flex items-center justify-between border-t border-paper/10 pt-4 text-[13px] text-paper/75">
          <span>{q.miles} mi included · delivered free</span>
          <span className="num font-semibold text-paper">{money(q.rent)}</span>
        </div>
        <button
          onClick={() => openBooking(id, { dur })}
          className="mt-4 w-full rounded-full py-3.5 text-[15px] font-semibold text-night transition hover:brightness-110"
          style={{ background: car.accent }}
        >
          Reserve the {car.model}
        </button>
      </div>
    </div>
  );
}
