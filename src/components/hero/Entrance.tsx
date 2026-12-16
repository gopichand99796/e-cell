import Image from "next/image";
import "./entrance.css";

// Runs while the HTML is parsed, before the browser can paint the hero.
// If hydration fails, release the cover so the static page remains usable.
const showCover = `
  (() => {
    const root = document.currentScript.parentElement;
    try {
      if (location.hash || scrollY || matchMedia("(prefers-reduced-motion: reduce)").matches ||
          sessionStorage.getItem("ecell-rise-v1")) return;
      root.hidden = false;
      root.setAttribute("data-boot", "");
      setTimeout(() => {
        if (root.hasAttribute("data-boot")) {
          root.hidden = true;
          root.removeAttribute("data-boot");
        }
      }, 8000);
    } catch {}
  })();
`;

export default function Entrance() {
  return (
    <div id="rise" role="dialog" aria-modal="true" aria-label="Welcome to E-Cell NIT Trichy" hidden suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: showCover }} />
      <div className="rise-loader" role="status" aria-label="Loading E-Cell" />
      <div className="rise-sky" aria-hidden>
        <div className="rise-haze" />
        <div className="rise-tower" />
        <div className="rise-halo" />
        {["E-Summit", "HeadStart", "Pitchers", "Founder's Meet"].map(name => (
          <div key={name} className="rise-note">
            <span>₹</span>{name}<small>E-CELL · NIT TRICHY · 2005</small>
          </div>
        ))}
      </div>
      <div className="rise-brand font-display">
        <Image src="/images/ecell-logo.png" alt="" width={306} height={476} loading="eager" />
        <div>E<span>-</span>CELL</div>
        <strong>NIT TRICHY</strong>
        <p>Where bold ideas find <span>capital.</span></p>
      </div>
      <button className="rise-enter" aria-label="Enter E-Cell NIT Trichy">
        <span>TAP TO ENTER</span>
      </button>
      <div className="rise-light" aria-hidden />
      <div className="rise-clouds" aria-hidden><i /><i /><i /><i /></div>
    </div>
  );
}
