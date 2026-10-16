import Image from "next/image";
import Link from "next/link";
import { nav } from "@/content/ecell";

// logo + main navigation, shared by the hero and the Members page
// On the homepage the hero coins carry Home and Initiatives, so the header only lists the rest.
export default function SiteHeader({ current, links = nav.filter((n) => n.header) }: { current?: string; links?: typeof nav }) {
  return (
    <header className="relative flex flex-wrap items-center justify-between gap-y-4 px-[clamp(1.25rem,5vw,5rem)] pt-[clamp(1.25rem,3vw,2.25rem)]">
      <Link href="/" className="flex items-center gap-3 rounded-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-champagne">
        <Image src="/images/ecell-logo.png" alt="" width={306} height={476} priority className="h-11 w-auto sm:h-12" />
        <span className="flex items-baseline gap-3">
          <span className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.02em]">E-Cell</span>
          <span className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-neutral-gold">NIT Trichy</span>
        </span>
      </Link>
      <nav aria-label="Main">
        <ul className="flex justify-end gap-x-[clamp(1.5rem,3vw,2.5rem)]">
          {links.map((n) => (
            <li key={n.label}>
              <a
                href={n.href}
                aria-current={current === n.href ? "page" : undefined}
                className="text-[0.85rem] font-semibold tracking-[0.04em] text-ivory/75 transition-colors aria-[current=page]:text-champagne duration-300 hover:text-champagne focus-visible:text-champagne focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-champagne"
              >
                {n.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
