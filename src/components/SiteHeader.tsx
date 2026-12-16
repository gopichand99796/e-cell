"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { nav } from "@/content/ecell";
import "./header.css";

export default function SiteHeader() {
  const [active, setActive] = useState("#home");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sections = nav.map(({ href }) => document.querySelector(href)!);
    const update = () => {
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const line = Math.max(window.innerHeight * .32, header.current!.offsetHeight + 40);
      let index = sections.length - 1;
      while (!bottom && index > 0 && sections[index].getBoundingClientRect().top > line) index--;
      setActive(nav[index].href);
      setScrolled(window.scrollY > 12);
    };
    const close = () => setOpen(false);
    const outside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) close();
    };
    const resize = new ResizeObserver(update);
    resize.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", close);
    document.addEventListener("pointerdown", outside);
    update();
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);

  return (
    <header ref={header} className="site-header" data-scrolled={scrolled} data-open={open}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <a href="#home" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-champagne">
        <Image src="/images/ecell-logo.png" alt="" width={306} height={476} priority className="h-11 w-auto sm:h-12" />
        <span className="flex items-baseline gap-3">
          <span className="font-display text-[1.4rem] font-semibold leading-none tracking-[-0.02em]">E-Cell</span>
          <span className="text-[0.7rem] font-medium uppercase tracking-[0.22em] text-neutral-gold">NIT Trichy</span>
        </span>
      </a>
      <button type="button" ref={toggle} className="site-toggle" aria-expanded={open}
        aria-label={open ? "Close navigation" : "Open navigation"} aria-controls="main-links"
        onClick={() => setOpen(!open)}>
        <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d={open ? "M5 5L19 19M19 5L5 19" : "M2 5H22M2 12H22M2 19H22"} />
        </svg>
      </button>
      <nav id="main-links" aria-label="Main">
        {nav.map(({ label, href }) => (
          <a key={href} href={href} aria-current={active === href ? "location" : undefined}
            onClick={() => setOpen(false)}>{label}</a>
        ))}
      </nav>
    </header>
  );
}
