import SiteHeader from "@/components/SiteHeader";
import Speakers from "@/components/Speakers";
import Entrance from "@/components/hero/Entrance";
import GoldDust from "@/components/GoldDust";
import Hero from "@/components/hero/Hero";
import Impact from "@/components/Impact";
import { About, Contact, Initiatives, Members } from "@/components/Sections";

export default function Home() {
  return (
    <>
      <Entrance />
      <main id="home" className="flex flex-1 flex-col">
        <SiteHeader />
        <GoldDust />
        <canvas
          id="capital-flow"
          aria-hidden
          className="capital-flow pointer-events-none fixed inset-0 z-20 h-[100dvh] w-full"
        />
        {/* the hero stays pinned while About slides over it like a curtain */}
        <div className="hero-stack grid grid-cols-1">
          <Hero />
          <About />
        </div>
        <Impact />
        <Initiatives />
        <Speakers />
        <Members />
        <Contact />
      </main>
    </>
  );
}
