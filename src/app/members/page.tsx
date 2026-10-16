import type { Metadata } from "next";
import GoldDust from "@/components/GoldDust";
import MembersCarousel from "@/components/MembersCarousel";
import { Contact } from "@/components/Sections";
import SiteHeader from "@/components/SiteHeader";
import { nav } from "@/content/ecell";

export const metadata: Metadata = {
  title: "Members · E-Cell NIT Trichy",
  description: "The team behind E-Cell NIT Trichy.",
};

export default function MembersPage() {
  return (
    <main className="flex flex-1 flex-col">
      <GoldDust />
      <SiteHeader current="/members" links={nav.filter((n) => n.label !== "Home")} />
      <section
        aria-labelledby="members-title"
        className="relative isolate overflow-x-clip px-[clamp(1.25rem,5vw,5rem)] pb-[clamp(5rem,10vw,8rem)] pt-[clamp(3rem,8vw,6rem)]"
      >
        {/* Capstone building, NIT Trichy */}
        <div aria-hidden className="campus-bg campus-capstone" />
        <p className="flex items-center gap-4 text-[0.72rem] font-medium uppercase tracking-[0.24em] text-champagne/90">
          <span aria-hidden className="h-px w-10 bg-gradient-to-r from-transparent to-champagne/70" />
          Members
        </p>
        <h1
          id="members-title"
          className="mt-6 font-display text-[clamp(2.6rem,5.6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.035em]"
        >
          Meet the team
        </h1>
        <MembersCarousel />
      </section>
      <Contact />
    </main>
  );
}
