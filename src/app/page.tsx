import Hero from "@/components/hero/Hero";
import { About, Contact, Initiatives } from "@/components/Sections";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <About />
      <Initiatives />
      <Contact />
    </main>
  );
}
