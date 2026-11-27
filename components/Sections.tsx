"use client";

import { useEffect, useState } from "react";
import { openBooking } from "@/lib/booking-store";
import { cars, money, spinFrames, type CarId } from "@/lib/fleet";
import { scrollToId } from "@/lib/lenis";
import { Spin } from "./Spin";
import { Logo } from "./ui";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setScrolled(window.scrollY > 40));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] transition-colors ${scrolled ? "bg-night/70 backdrop-blur-md" : ""}`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 md:h-20 md:px-10">
        <button onClick={() => window.scrollTo({ top: 0 })} aria-label="Vice Key Exotics, back to top">
          <Logo />
        </button>
        <nav className="hidden items-center gap-8 text-[14px] text-paper/75 md:flex">
          {cars.map((c) => (
            <button key={c.id} onClick={() => scrollToId(c.id)} className="transition hover:text-paper">
              {c.make}
            </button>
          ))}
          <button onClick={() => scrollToId("how")} className="transition hover:text-paper">
            How it works
          </button>
        </nav>
        <button
          onClick={() => openBooking("aventador")}
          className="rounded-full bg-pink px-4 py-2 text-[13.5px] font-semibold text-night transition hover:brightness-110 md:px-5 md:py-2.5"
        >
          Book a car
        </button>
      </div>
    </header>
  );
}

/** Showroom spin for the car just shown, then a teaser for the next car. */
export function NextKey({ from }: { from: CarId }) {
  const i = cars.findIndex((c) => c.id === from);
  const car = cars[i];
  const next = cars[i + 1];
  return (
    <>
      {spinFrames[from] > 0 && (
        <div className="bg-night pt-16 md:pt-24">
          <div className="mb-6 px-5 text-center">
            <div className="spec" style={{ color: car.accent }}>
              Showroom
            </div>
            <div className="display mt-2 text-[34px] md:text-[54px]">
              Spin the <em>{car.model}</em>
            </div>
          </div>
          <Spin id={from} frames={spinFrames[from]} accent={car.accent} model={`${car.make} ${car.model}`} />
        </div>
      )}
      {next && (
        <div className="flex flex-col items-center gap-3 bg-night py-16 text-center md:py-24">
          <div className="spec text-mist">Next key</div>
          <div className="display text-[38px] md:text-[60px]">
            {next.make} <em style={{ color: next.accent }}>{next.model}</em>
          </div>
          <div className="text-[14px] text-mist">{next.spot}</div>
        </div>
      )}
    </>
  );
}

export function Fleet() {
  return (
    <section className="bg-slate px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-[1200px]">
        <div className="spec text-aqua">The fleet</div>
        <h2 className="display mt-4 text-[44px] md:text-[72px]">Four keys. Choose wisely.</h2>
        <div className="mt-12 grid gap-3 md:grid-cols-4">
          {cars.map((c) => (
            <div key={c.id} className="flex flex-col rounded-3xl border border-paper/10 bg-night p-6">
              <img src={`/img/keys/${c.id}.webp`} alt={`${c.make} ${c.model} key`} className="mx-auto h-24 w-auto object-contain" />
              <div className="spec mt-5 !text-[9.5px]" style={{ color: c.accent }}>
                {c.make}
              </div>
              <div className="display mt-1 text-[30px]">{c.model}</div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-[12px] text-mist">
                {[
                  ["hp", c.hp],
                  ["0–60", c.zeroSixty],
                  ["seats", c.seats],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd className="num text-[16px] font-semibold text-paper">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 flex items-baseline justify-between border-t border-paper/10 pt-4">
                <span className="num text-[22px] font-semibold">{money(c.day)}</span>
                <span className="text-[12.5px] text-mist">per day · {money(c.deposit)} deposit</span>
              </div>
              <button
                onClick={() => openBooking(c.id)}
                className="mt-5 rounded-full py-3 text-[14px] font-semibold text-night transition hover:brightness-110"
                style={{ background: c.accent }}
              >
                Reserve
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps = [
  ["01", "Pick a key", "Choose the car, how long you want it and where you are. Prices are all-in except tax: no surprise mileage packs."],
  ["02", "We bring it to you", "Hotel valet, your condo, or curbside at MIA. A concierge walks you around the car and hands you the key."],
  ["03", "Drive Miami", "Ocean Drive at night, the causeway at sunset. When you're done, we pick it up wherever you leave it."],
];

export function How() {
  return (
    <section id="how" className="bg-night px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1200px]">
        <div className="spec text-aqua">How it works</div>
        <h2 className="display mt-4 max-w-[16ch] text-[46px] md:text-[84px]">
          Key in your hand in <em className="neon">under an hour.</em>
        </h2>
        <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map(([n, title, body]) => (
            <div key={n} className="border-t border-paper/15 pt-6">
              <div className="num spec text-pink">{n}</div>
              <div className="display mt-3 text-[30px]">{title}</div>
              <p className="mt-3 text-[15.5px] leading-relaxed text-paper/70">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const faqs = [
  ["How old do I need to be?", "25 or older with a valid driver's license. International licenses are fine with your passport."],
  ["How does the deposit work?", "It's a hold on your card, not a charge. We release it 48 hours after the car comes back in the condition it left."],
  ["Is insurance included?", "Every rental carries our commercial coverage. Bring proof of your own full-coverage policy, or add our damage waiver at checkout."],
  ["Can you deliver to my hotel or the airport?", "Yes. Hotel and condo delivery is free across Miami Beach, Brickell and Downtown. MIA curbside hand-off is $150."],
  ["Can I hire a driver instead?", "Add a chauffeur by the hour to any car. Great for weddings, birthdays and a first night out."],
];

export function Faq() {
  return (
    <section className="bg-night px-5 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-[900px]">
        <div className="spec text-aqua">Before you book</div>
        <h2 className="display mt-4 text-[44px] md:text-[64px]">The fine print, in plain English.</h2>
        <div className="mt-10 divide-y divide-paper/10 border-y border-paper/10">
          {faqs.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium">
                {q}
                <span className="text-pink transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 max-w-[60ch] text-[15.5px] leading-relaxed text-paper/70">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-paper/10 bg-night px-5 pb-28 pt-16 md:px-10 md:pb-16">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <div>
          <Logo />
          <p className="mt-4 max-w-[40ch] text-[14px] text-mist">
            Exotic car rentals delivered across Miami Beach, Brickell and Downtown. Open 7 days, 8 AM to midnight.
          </p>
          <p className="num mt-2 text-[14px] text-paper/80">(305) 555-0144</p>
        </div>
        <p className="max-w-[48ch] text-[12px] leading-relaxed text-mist">
          Vice Key Exotics is a fictional brand. This is a demo site: cars, prices and phone number are
          placeholders, imagery is AI-generated, and nothing you enter is sent anywhere. Lamborghini, Ferrari, Rolls-Royce
          and McLaren are trademarks of their owners.
          <br />
          <br />
          Engine sounds are real recordings of similar engines: “Ferrari Engine On Front” by Oscar_Patrick
          (freesound.org/s/812434, CC BY 4.0); “McLaren MP4-12C” by Edvvc (Wikimedia Commons, CC BY-SA 3.0), trimmed and
          normalized; Lamborghini Murciélago and vintage Bentley recordings by cheesepuff and AlexMilsom (Freesound, CC0).
        </p>
      </div>
    </footer>
  );
}

/** Mobile-only sticky "Book" pill, revealed once the hero is behind you. */
export function BookBar() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setVisible(window.scrollY > 5.6 * window.innerHeight));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex items-center justify-between rounded-full border border-paper/15 bg-night/80 py-2 pl-5 pr-2 backdrop-blur-md transition md:hidden"
      style={{ transform: visible ? "none" : "translateY(140%)" }}
    >
      <span className="text-[13.5px] text-paper/80">From {money(Math.min(...cars.map((c) => c.day)))}/day · delivered</span>
      <button onClick={() => openBooking("aventador")} className="rounded-full bg-pink px-5 py-2.5 text-[14px] font-semibold text-night">
        Book
      </button>
    </div>
  );
}
