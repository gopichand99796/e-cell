export { default as Initiatives } from "./initiatives/Initiatives";
import MembersCarousel from "@/components/MembersCarousel";
import { words } from "@/components/reveal";
import { contact, managers, coreMembers, coordinators } from "@/content/ecell";

const gutter = "px-[clamp(1.25rem,5vw,5rem)]";
const eyebrow = "flex items-center gap-4 text-[0.72rem] font-medium uppercase tracking-[0.24em] text-champagne/90";
const rule = <span aria-hidden className="reveal-rule h-px w-10 bg-gradient-to-r from-transparent to-champagne/70" />;


export { default as About } from "./About";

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
      {coreMembers.length > 0 && (
        <>
          <h3 id="core-members" className="mt-10 text-center font-display text-3xl font-semibold text-champagne">Core Members</h3>
          <MembersCarousel members={coreMembers} label="Core Members" />
        </>
      )}
      <h3 className="mt-16 text-center font-display text-3xl font-semibold text-champagne">Managers</h3>
      <MembersCarousel members={managers} label="Managers" />
      <h3 id="coordinators" className="mt-16 text-center font-display text-3xl font-semibold text-champagne">Coordinators</h3>
      <MembersCarousel members={coordinators} label="Coordinators" />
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
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-neutral-gold">President</p>
          <p className="mt-2 font-display text-2xl font-semibold text-ivory">{contact.president.name}</p>
          <a className={link} href={`tel:${contact.president.phone.replaceAll(" ", "")}`}>{contact.president.phone}</a>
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
