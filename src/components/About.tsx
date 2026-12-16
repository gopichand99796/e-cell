import Image from "next/image";
import { about } from "@/content/ecell";
import "./about.css";

const icons = [
  "M9 17h6m-5 4h4M8 14C1 6 9 1 12 2c5 0 10 6 4 12l-1 3H9zM12 17v-6m-2-2 2 2 2-2",
  "M3 4v17h18M7 16l5-6 3 2 6-8m-6 0h6v6",
  "M5 21v-2a7 6 0 0 1 14 0v2M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 6a3 3 0 0 0 0 6m16-6a3 3 0 0 1 0 6M1 20v-2q0-3 4-4m18 6v-2q0-3-4-4",
];

function Medallion() {
  return (
    <div className="medallion" aria-hidden>
      <div className="medallion-face">
        <Image src="/images/ecell-logo.png" alt="" width={306} height={476} className="medallion-logo" />
      </div>
      <div className="about-orbit"><i /><i /><i /><i /></div>
    </div>
  );
}

export default function About() {
  return (
    <section id="about" className="about-curtain about-grid" aria-labelledby="about-title">
      {["About E-Cell", "Our Mission", "Our Focus", "Our Vision"].map((title,i) => (
        <div className="about-region" key={title}>
          <div>
            <h2 id={i === 0 ? "about-title" : undefined} className="font-display">{title}</h2>
            {i === 2 ? (
              <ul>
                {about.focus.map((item,j) => (
                  <li key={item}>
                    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[j]} /></svg>
                    {item}
                  </li>
                ))}
              </ul>
            ) : <p>{[about.introduction, about.mission, null, about.vision][i]}</p>}
          </div>
        </div>
      ))}
      <div className="about-axis horizontal" aria-hidden><i /><i /></div>
      <div className="about-axis vertical" aria-hidden><i /><i /></div>
      <Medallion />
    </section>
  );
}
