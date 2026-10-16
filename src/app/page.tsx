import GoldDust from "@/components/GoldDust";
import Hero from "@/components/hero/Hero";
import Impact from "@/components/Impact";
import { About, Contact, Initiatives, Members } from "@/components/Sections";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <GoldDust />
      {/* the hero stays pinned while About slides over it like a curtain */}
      <div className="hero-stack">
        <Hero />
        <About />
      </div>
      <Impact />
      <Initiatives />
      <Members />
      <Contact />
    </main>
  );
}
