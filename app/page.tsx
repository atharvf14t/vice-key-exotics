import { Fragment } from "react";
import { BookingSheet } from "@/components/Booking";
import { CarChapter } from "@/components/CarChapter";
import { Hero } from "@/components/Hero";
import { BookBar, Faq, Fleet, Footer, Header, How, NextKey } from "@/components/Sections";
import { cars } from "@/lib/fleet";
import { SmoothScroll } from "@/lib/lenis";

export default function Home() {
  return (
    <main>
      <SmoothScroll />
      <Header />
      <Hero />
      {cars.map((c) => (
        <Fragment key={c.id}>
          <CarChapter id={c.id} />
          <NextKey from={c.id} />
        </Fragment>
      ))}
      <Fleet />
      <How />
      <Faq />
      <Footer />
      <BookBar />
      <BookingSheet />
    </main>
  );
}
