// Square portrait windows in the supplied event posters, in source pixels.
const posters = { 3641: [1414,332], 3653: [567,373], 3713: [854,361], 3720: [567,369], 3913: [842,374], 3926: [560,371] };
function speaker(name: string, role: string, event: string, image: keyof typeof posters,
  x: number, y: number, size: number) {
  const [width, height] = posters[image];
  return { name, role, event, portrait: {
    backgroundImage: `url(/images/speakers/${image}.png)`,
    backgroundSize: `${100 * width / size}% auto`,
    backgroundPosition: `${100 * x / (width - size)}% ${100 * y / (height - size)}%`,
  }};
}

const summit = "E-Summit ’26";
const guest = "Guest lecture";
const fireside = "Fireside chat";
const inaugural = "E-Summit ’24 · Inaugural address";

export const speakers = [
  speaker("Prasanna Sankar", "Co-founder, Rippling & 0xPPL · Angel investor", summit, 3641, 53, 83, 178),
  speaker("Senthil Kumar V", "Co-founder, Qube Cinema", summit, 3641, 342, 87, 178),
  speaker("Anirban Bhattacharyya", "Founder, Amplo Global Inc.", summit, 3641, 626, 87, 178),
  speaker("Mohit Tyagi", "Director, Competishun", summit, 3641, 911, 83, 178),
  speaker("Swathi Damodaran", "Associate, Growth Equity · Trifecta Capital", guest, 3713, 617, 96, 171),
  speaker("Ashish Gupta", "CTO & CPO, Progcap", summit, 3641, 1202, 88, 165),
  speaker("Vinamra Agrawal", "Founder, Brandhero", summit + " · Design is Differentiation", 3653, 40, 104, 175),
  speaker("V. Saravanan", "District Collector & District Magistrate, Tiruchirappalli", summit, 3653, 349, 116, 170),
  speaker("Anubhav Dubey", "Founder, Chai Sutta Bar", guest, 3713, 55, 104, 177),
  speaker("Sanjay Arora", "Founder & CEO, Shells Advertising Inc.", guest, 3713, 318, 122, 150),
  speaker("Abhishek Shah", "Principal, Elev8 Venture Partners", guest, 3720, 43, 98, 172),
  speaker("Arpit", "Investment Partner, Blume Ventures", guest, 3720, 343, 96, 187),
  speaker("Devesh Bochre", "Co-founder, Gold Energy Drink", fireside, 3913, 156, 154, 123),
  speaker("Manoj Sanker", "Co-founder, Nemo.Care", fireside, 3913, 438, 156, 121),
  speaker("Abhishek Acharya", "Co-founder, Theka Coffee", fireside, 3913, 714, 150, 128),
  speaker("Yashish Dahiya", "CEO & Co-founder, Policybazaar.com", inaugural, 3926, 3, 146, 159),
  speaker("Dr. Srinivasan Sundarrajan", "Former Director, NIT Trichy · Education Advisor, GITAM University", inaugural, 3926, 283, 145, 146),
];
