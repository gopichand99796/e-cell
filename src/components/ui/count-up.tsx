"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

// Odometer-style counter: every digit column rolls from 0 up to its final digit once `start` turns true.
// Pure CSS transforms, no animation library. Separators and suffixes are plain text and never roll.

type Props = {
  value: number;
  duration?: number; // ms
  delay?: number; // ms
  separator?: string;
  className?: string;
};

const MAX_ROLL = 19; // digits a column passes through at most, so large numbers stay cheap

export default function CountUp({ value, duration = 1900, delay = 0, separator = ",", className }: Props) {
  const figure = useRef<HTMLSpanElement>(null);
  // Direct links and server-rendered pages should always show the real total.
  // Leaving the viewport arms the next count-up.
  const [start, setStart] = useState(true);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setStart(false);
      else if (entry.intersectionRatio >= .5) setStart(true);
    }, { threshold: [0, .5] });
    observer.observe(figure.current!);
    return () => observer.disconnect();
  }, []);

  const text = value.toLocaleString("en-US").replace(/,/g, separator);
  const digits = text.replace(/\D/g, "").length;
  let place = digits;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={figure} aria-hidden className="count-up">
        {[...text].map((ch, i) => {
          if (!/\d/.test(ch)) return <span key={i}>{ch}</span>;
          place -= 1;
          // the column for 10^place passes through every value of floor(value / 10^place), ending on its digit
          const passes = Math.floor(value / 10 ** place);
          const tail = Array.from({ length: Math.min(passes, MAX_ROLL) }, (_, k) => (passes - Math.min(passes, MAX_ROLL) + k + 1) % 10);
          const strip = [0, ...tail];
          return (
            <span key={i} className="count-up-col">
              <span
                className="count-up-strip"
                style={
                  {
                    transform: start ? `translateY(${-(strip.length - 1) / strip.length * 100}%)` : "translateY(0)",
                    transitionDuration: start ? `${duration}ms` : "0ms",
                    transitionDelay: start ? `${delay + (digits - 1 - place) * 60}ms` : "0ms",
                  } as CSSProperties
                }
              >
                {strip.map((d, k) => (
                  <span key={k}>{d}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
