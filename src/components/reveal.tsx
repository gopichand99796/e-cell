import type { CSSProperties } from "react";

// each word rises out of its own mask as the heading scrolls in (scroll-driven, see globals.css)
export const words = (text: string, from = 0) =>
  text.split(" ").flatMap((w, i) => [
    i ? " " : "",
    <span key={w + i} className="reveal-mask">
      <span className="reveal-word" style={{ "--i": from + i } as CSSProperties}>
        {w}
      </span>
    </span>,
  ]);
