// Copied from the official site, https://e-cellnitt.org/ (October 2026). Keep in sync with it.

export const about = [
  "Established in 2005, E-Cell NIT Trichy has always strived to foster the spirit of entrepreneurial thought and enterprise into the talented minds of our campus. Whether through events, guest lectures, or workshops, the underlying principles have always remained the same, driven forward by a team of strong and motivated individuals every year.",
  "We seek to develop a vibrant startup culture, community, and ecosystem on our campus and enable the dreams of young budding entrepreneurs to take their ideas to the next level.",
];

export type Initiative = { name: string; image: string; body: string[]; points?: string[] };

// Order and photos as specified by E-Cell (October 2026); the carousel shows them in this order.
export const initiatives: Initiative[] = [
  {
    name: "E-Summit",
    image: "/images/initiatives/01-e-summit.jpg",
    body: [
      "E-Summit is E-Cell NIT Trichy's annual flagship event, uniting entrepreneurs, innovators, and industry leaders from across India. It provides a platform for students to explore entrepreneurship through competitions, workshops, and inspiring sessions.",
      "The 2025 edition witnessed over 1000 participants, featuring guest lectures, panel discussions, and high-energy events that encouraged creativity, innovation, and bold thinking.",
    ],
  },
  {
    name: "Pitchers",
    image: "/images/initiatives/02-pitchers.jpg",
    body: [
      "Pitchers is a 36-hour online startup hackathon where participants team up, build ideas rapidly, and receive continuous mentorship. It encourages fast execution, creativity, and teamwork to develop the next big startup concept.",
    ],
  },
  {
    name: "Startup Internship Portal",
    image: "/images/initiatives/03-startup-internship-portal.jpg",
    body: [
      "The Startup Internship Portal (SIP) connects startups with talented students at NIT Trichy. It streamlines the hiring process by helping startups post opportunities, screen applications, and onboard interns seamlessly.",
      "SIP enables founders to find skilled contributors while giving students hands-on startup experience, industry exposure, and mentorship. Through strong industry collaborations, SIP continues to strengthen the campus startup ecosystem.",
    ],
  },
  {
    name: "Founder's Meet",
    image: "/images/initiatives/04-founders-meet.jpg",
    body: [
      "Founder's Meet brings together all student founders of NIT Trichy for an open roundtable discussion. It creates a space for sharing journeys, exchanging ideas, discussing challenges, and fostering deeper collaboration within the campus startup ecosystem.",
    ],
  },
  {
    name: "E-Cell Community",
    image: "/images/initiatives/05-e-cell-community.jpg",
    body: [
      "The E-Cell Community initiative builds a vibrant space for students interested in entrepreneurship. It promotes learning, collaboration, and exploration through informative content, discussions, and interactive sessions.",
      "One key highlight is the Career Spotlight Series, which helps freshmen understand diverse fields such as software development, product management, and consulting, empowering them to make informed career choices.",
    ],
  },
  {
    name: "HeadStart",
    image: "/images/initiatives/06-headstart.jpg",
    body: [
      "HeadStart is E-Cell's pre-incubation program designed to help students develop strong business ideas and build early prototypes over 6–8 weeks with structured support.",
      "The 2025 edition saw participation from 33 teams and 120+ students. The program included weekly workshops on business models, MVP development, customer validation, and go-to-market strategies, along with personalized one-on-one mentorship.",
    ],
  },
  {
    name: "Build 0 to 1",
    image: "/images/initiatives/07-build-0-to-1.jpg",
    body: [
      "Build 0 to 1 is E-Cell NIT Trichy's exclusive program that supports early-stage campus startups. The initiative helps founders refine their ideas, build products, and launch within a short cycle.",
      "Each startup is paired with an E-Cell member (POC) who provides hands-on assistance, exposure, and continuous guidance.",
      "Build 0 to 1 not only accelerates startup progress but also cultivates an entrepreneurial mindset among students.",
    ],
    points: [
      "Funding and growth support",
      "Mentorship across multiple domains",
      "Networking with founders and industry leaders",
      "Access to essential tools and infrastructure",
      "Dedicated teams for tech, product, design, and marketing",
    ],
  },
];

export const contact = {
  person: { name: "Ritik Siklighar", role: "President", phone: "+91 82790 85977" },
  email: "sikkritik@gmail.com",
  address: "Tanjore Main Road, National Highway 67, Near BHEL Trichy, Tiruchirappalli, Tamil Nadu 620015",
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/ecellnitt/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/ecellnitt/" },
    { label: "YouTube", href: "https://www.youtube.com/@ECellNITTrichy" },
    { label: "Twitter", href: "https://twitter.com/ecell_nitt" },
    { label: "Facebook", href: "https://www.facebook.com/ecell.nit.trichy/" },
  ],
  members: "https://e-cellnitt.org/members.html",
};

// The four navigation coins in the hero. Paths start with "/" so the same links work from the Members page.
// `header` marks the ones the text header also shows on the homepage, where the coins carry the rest.
export const nav = [
  { label: "Home", href: "/#home", header: false },
  { label: "About", href: "/#about", header: true },
  { label: "Initiatives", href: "/#events", header: false },
  { label: "Members", href: "/members", header: true },
];

// "Our impact" figures. Each one is historical and tied to its edition or period, not a cumulative total.
// `source` says where the figure comes from; a stat without one renders as a marked placeholder.
export type Stat = { values: number[]; suffix?: string; label: string; detail: string; source: string | null };
export const stats: Stat[] = [
  { values: [21], label: "Years of legacy", detail: "Since 2005", source: "about[0]: established in 2005" },
  { values: [1000], suffix: "+", label: "E-Summit participants", detail: "2025 edition", source: "initiatives E-Summit: 2025 edition, over 1000 participants" },
  { values: [120], suffix: "+", label: "Students at HeadStart", detail: "2025 edition", source: "initiatives HeadStart: 2025 edition, 120+ students" },
  {
    values: [334, 34],
    label: "Applicants and students who secured internships",
    detail: "Startup Internship Programme · 2021–22",
    source: null, // supplied 2026-10-16 without a source document; set a source once verified to show the figures
  },
];

// From the team screenshot supplied on 2026-10-16, in its order. Photos are cropped from it.
// The surname is spelled "Siglikhar" there and "Siklighar" in the contact details above; confirm which is right.
export const members = [
  { name: "Ritik Siglikhar", role: "President", photo: "/images/members/ritik-siglikhar.jpg" },
  { name: "Tharun Kumar", role: "Treasurer & Overall Co-ordinator", photo: "/images/members/tharun-kumar.jpg" },
  { name: "Fazal Khan", role: "Chairperson", photo: "/images/members/fazal-khan.jpg" },
  { name: "Nehal", role: "Head of Campus Start-ups", photo: "/images/members/nehal.jpg" },
  { name: "Dev Kumar Mishra", role: "Head of Club Affairs", photo: "/images/members/dev-kumar-mishra.jpg" },
];
