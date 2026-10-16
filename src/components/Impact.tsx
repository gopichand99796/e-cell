"use client";

import { useEffect, useRef, useState } from "react";
import CountUp from "@/components/ui/count-up";
import { words } from "@/components/reveal";
import { stats } from "@/content/ecell";

// "Our impact": four historical figures, each tied to its edition or period. Counters roll once, on first view.
export default function Impact() {
  const ref = useRef<HTMLElement>(null);
  const [start, setStart] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setStart(true);
        io.disconnect(); // once per visit
      },
      { threshold: 0.35 },
    );
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      id="impact"
      aria-labelledby="impact-title"
      className="relative isolate overflow-clip px-[clamp(1.25rem,5vw,5rem)] py-[clamp(5rem,11vw,9rem)]"
    >
      {/* Orion building, NIT Trichy */}
      <div aria-hidden className="campus-bg campus-orion" />

      <p className="flex items-center gap-4 text-[0.72rem] font-medium uppercase tracking-[0.24em] text-champagne/90">
        <span aria-hidden className="reveal-rule h-px w-10 bg-gradient-to-r from-transparent to-champagne/70" />
        Our impact
      </p>
      <h2
        id="impact-title"
        className="mt-6 max-w-[16ch] font-display text-[clamp(2.6rem,5.6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.035em]"
      >
        {words("Built over years.")} <span className="text-champagne">{words("Measured in impact.", 3)}</span>
      </h2>
      <p className="mt-6 max-w-[34rem] text-[clamp(1rem,1.25vw,1.125rem)] leading-[1.7] text-ivory/72">
        Two decades of turning entrepreneurial ambition into action.
      </p>

      <dl className="mt-[clamp(3rem,6vw,5rem)] grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className="impact-stat">
            <dt className="order-2 mt-4 text-[1rem] font-medium leading-snug text-ivory">{s.label}</dt>
            <dd className="order-3 mt-1 text-[0.75rem] font-medium uppercase tracking-[0.18em] text-neutral-gold">
              {s.detail}
            </dd>
            <dd className="impact-figure order-1">
              {s.source ? (
                s.values.map((v, k) => (
                  <span key={k} className="inline-flex items-baseline">
                    {k > 0 && (
                      <span aria-label="to" className="impact-arrow">
                        →
                      </span>
                    )}
                    <CountUp value={v} start={start} delay={i * 180 + k * 450} />
                    {s.suffix && <span className="impact-suffix">{s.suffix}</span>}
                  </span>
                ))
              ) : (
                // no verified source yet: hold the space without publishing the figure
                <span className="impact-pending">
                  <span aria-hidden>{s.values.map(() => "—").join(" → ")}</span>
                  <span className="impact-pending-note">Figure pending verification</span>
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
