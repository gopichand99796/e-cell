import { about, contact, initiatives } from "@/content/ecell";

const gutter = "px-[clamp(1.25rem,5vw,5rem)]";
const eyebrow = "flex items-center gap-4 text-[0.72rem] font-medium uppercase tracking-[0.24em] text-champagne/90";
const rule = <span aria-hidden className="h-px w-10 bg-gradient-to-r from-transparent to-champagne/70" />;

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className={`${gutter} scroll-mt-8 py-[clamp(5rem,12vw,9rem)]`}>
      <div className="grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16">
        <div>
          <p className={eyebrow}>
            {rule}About
          </p>
          <h2
            id="about-title"
            className="mt-6 font-serif text-[clamp(2.5rem,5vw,4.25rem)] font-light leading-[1.02] text-balance"
          >
            Fostering enterprise <em className="font-normal text-champagne">since 2005.</em>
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
    <section id="events" aria-labelledby="events-title" className={`${gutter} scroll-mt-8 pb-[clamp(5rem,12vw,9rem)]`}>
      <p className={eyebrow}>
        {rule}Initiatives
      </p>
      <h2 id="events-title" className="mt-6 font-serif text-[clamp(2.5rem,5vw,4.25rem)] font-light leading-[1.02]">
        What we run
      </h2>
      <div className="mt-[clamp(2.5rem,5vw,4rem)] border-t border-ivory/10">
        {initiatives.map((it) => (
          <article
            key={it.name}
            className="grid gap-4 border-b border-ivory/10 py-[clamp(2rem,4vw,3rem)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16"
          >
            <h3 className="font-serif text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.1] text-ivory">
              {it.name}
            </h3>
            <div className="flex max-w-[38rem] flex-col gap-4 text-[1rem] leading-[1.75] text-ivory/68">
              {it.body.slice(0, it.points ? 2 : undefined).map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
              {it.points && (
                <>
                  <ul className="flex flex-col gap-2 text-ivory/80">
                    {it.points.map((pt) => (
                      <li key={pt} className="flex gap-3">
                        <span aria-hidden className="mt-[0.8em] h-px w-3 shrink-0 bg-antique" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                  {it.body.slice(2).map((p) => (
                    <p key={p.slice(0, 24)}>{p}</p>
                  ))}
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Contact() {
  const link = "text-ivory/85 underline decoration-ivory/25 underline-offset-4 transition-colors hover:text-champagne hover:decoration-champagne";
  return (
    <footer id="contact" aria-labelledby="contact-title" className={`${gutter} border-t border-ivory/10 bg-ink-soft py-[clamp(4rem,8vw,6rem)]`}>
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
          <p className="mt-2 font-serif text-[1.5rem] text-ivory">{contact.person.name}</p>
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
              <a className={link} href={contact.members} target="_blank" rel="noopener noreferrer">
                Members
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
