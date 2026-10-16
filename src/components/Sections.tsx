import InitiativesCarousel from "@/components/InitiativesCarousel";
import MembersCarousel from "@/components/MembersCarousel";
import { words } from "@/components/reveal";
import { about, contact } from "@/content/ecell";

const gutter = "px-[clamp(1.25rem,5vw,5rem)]";
const eyebrow = "flex items-center gap-4 text-[0.72rem] font-medium uppercase tracking-[0.24em] text-champagne/90";
const rule = <span aria-hidden className="reveal-rule h-px w-10 bg-gradient-to-r from-transparent to-champagne/70" />;


export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className={`${gutter} about-curtain relative isolate z-10 scroll-mt-8 overflow-clip bg-ink py-[clamp(5rem,12vw,9rem)]`}>
      {/* Capstone building, NIT Trichy */}
      <div aria-hidden className="campus-bg campus-about" />
      <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div>
          <p className={eyebrow}>
            {rule}About
          </p>
          <h2
            id="about-title"
            className="mt-6 font-display text-[clamp(2.6rem,5.6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-balance"
          >
            {words("Fostering enterprise")} <em className="not-italic text-champagne">{words("since 2005.", 2)}</em>
          </h2>
        </div>
        <div className="flex max-w-[38rem] flex-col gap-6 text-[clamp(1rem,1.25vw,1.125rem)] leading-[1.75] text-ivory/72 md:pt-12">
          {about.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Initiatives() {
  return (
    <section id="events" aria-labelledby="events-title" className={`${gutter} relative isolate scroll-mt-8 overflow-x-clip pb-[clamp(5rem,12vw,9rem)]`}>
      {/* Central Library, NIT Trichy */}
      <div aria-hidden className="campus-bg campus-library" />
      <p className={eyebrow}>
        {rule}Initiatives
      </p>
      <h2 id="events-title" className="mt-6 font-display text-[clamp(2.6rem,5.6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.035em]">
        {words("What we run")}
      </h2>
      <InitiativesCarousel />
    </section>
  );
}

export function Members() {
  return (
    <section id="members" aria-labelledby="members-title" className={`${gutter} relative isolate scroll-mt-8 overflow-x-clip pb-[clamp(5rem,10vw,8rem)] pt-[clamp(3rem,8vw,6rem)]`}>
      {/* Capstone building, NIT Trichy */}
      <div aria-hidden className="campus-bg campus-capstone" />
      <p className={eyebrow}>
        {rule}Members
      </p>
      <h2 id="members-title" className="mt-6 font-display text-[clamp(2.6rem,5.6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.035em]">
        {words("Meet the team")}
      </h2>
      <MembersCarousel />
    </section>
  );
}

export function Contact() {
  const link = "text-ivory/85 underline decoration-ivory/25 underline-offset-4 transition-colors hover:text-champagne hover:decoration-champagne";
  return (
    <footer id="contact" aria-labelledby="contact-title" className={`${gutter} relative isolate scroll-mt-8 overflow-clip border-t border-ivory/10 bg-ink-soft py-[clamp(4rem,8vw,6rem)]`}>
      {/* Orion building, NIT Trichy */}
      <div aria-hidden className="campus-bg campus-contact" />
      <p className={eyebrow}>
        {rule}Contact us
      </p>
      <h2 id="contact-title" className="sr-only">
        Contact
      </h2>
      <div className="mt-10 grid gap-10 text-[0.95rem] leading-[1.7] text-ivory/68 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-neutral-gold">
            {contact.person.role}
          </p>
          <p className="mt-2 font-display text-[1.5rem] font-semibold tracking-[-0.02em] text-ivory">{contact.person.name}</p>
          <p className="mt-1 flex flex-col">
            <a className={link} href={`tel:${contact.person.phone.replace(/\s/g, "")}`}>
              {contact.person.phone}
            </a>
            <a className={link} href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
          </p>
        </div>
        <div>
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-neutral-gold">Address</p>
          <address className="mt-2 max-w-[22rem] not-italic">{contact.address}</address>
        </div>
        <div>
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-neutral-gold">Follow</p>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
            {contact.socials.map((s) => (
              <li key={s.label}>
                <a className={link} href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
            <li>
              <a className={link} href="#members">
                Members
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
