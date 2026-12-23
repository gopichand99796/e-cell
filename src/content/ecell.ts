// Copied from the official site, https://e-cellnitt.org/ (October 2026). Keep in sync with it.

export const about = {
  introduction: "Since 2005, E-Cell NIT Trichy has fostered entrepreneurship on campus through events, guest lectures and workshops.",
  mission: "We help students test ideas, build prototypes and learn from founders who have started ventures of their own.",
  focus: ["Ideation & validation", "Prototyping & growth", "Community & mentorship"],
  vision: "We want every student at NIT Trichy with an idea to find the people, skills and support to build a venture.",
};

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
  president: { name: "Bavin", phone: "+91 74183 17065" },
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

export const nav = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Impact", href: "#impact" },
  { label: "Initiatives", href: "#events" },
  { label: "Past Speakers", href: "#speakers" },
  { label: "Members", href: "#members" },
  { label: "Contact", href: "#contact" },
];

// "Our impact" figures. Each one is historical and tied to its edition or period, not a cumulative total.
export const stats = [
  { value: 21, label: "Years of legacy", detail: "Since 2005" }, // about.introduction: established in 2005
  { value: 1000, suffix: "+", label: "E-Summit participants", detail: "2025 edition" }, // E-Summit text
  { value: 120, suffix: "+", label: "Students at HeadStart", detail: "2025 edition" }, // HeadStart text
];

export type TeamMember = { name: string; role: string; photo: string };

function department(team: string, members: [name: string, filename: string][]): TeamMember[] {
  return members.map(([name, filename]) => ({
    name,
    role: `${team} Manager`,
    photo: "/images/managers/" + filename,
  }));
}

export const managers = [
  ...department("Operations", [
    ["Ananya Kaushik", "ananya-kaushik.webp"],
    ["Abhijith K", "abhijith-k.webp"],
    ["Sravan Ravilla", "sravan-ravilla.webp"],
    ["Vraja VC", "vraja-vc.webp"],
    ["Ganesh Bhavaraju", "ganesh-bhavaraju.webp"],
    ["Manish Ghule", "manish-ghule.webp"],
    ["Samarth", "samarth.webp"],
    ["Abhirami", "abhirami.webp"],
  ]),
  ...department("Design", [
    ["Abhishek Srujan", "abhishek-srujan.webp"],
    ["Sruthi Pulavarty", "sruthi-pulavarty.webp"],
    ["Sneha Kumari", "sneha-kumari.webp"],
  ]),
  ...department("Tech", [
    ["Ashwitha Gollapalli", "ashwitha-gollapalli.webp"],
    ["Navin Kumar", "naveen-kumar.webp"],
    ["Abhishek Patil", "abhishek-patil.webp"],
    ["Pradeep R", "pradeep-r.webp"],
    ["Bhupesh Sundar", "bhupesh-sundar.webp"],
  ]),
  ...department("AI and Automation", [
    ["Nitesh Kumar", "nitesh-kumar.webp"],
    ["Saksham Tiwari", "saksham-tiwari.webp"],
    ["Buvanesh Pulugarajan", "buvanesh-pulugarajan.webp"],
    ["Aarya Sutar", "arya-sutar.webp"],
  ]),
];

export const coreMembers: TeamMember[] = [
  { name: "Tejas", role: "Treasurer" },
  { name: "Tulsi Patidar", role: "External Affairs" },
  { name: "Kaif", role: "Internal Affairs" },
  { name: contact.president.name, role: "President" },
  { name: "Hem Sai", role: "Chairperson" },
].map(({ name, role }) => ({
  name,
  role,
  photo: `/images/core/${name.toLowerCase().replaceAll(" ", "-")}.webp`,
}));

// Coordinators from the supplied E-Cell introduction posters (duplicate omitted).
export const coordinators: TeamMember[] = [
  { name: "Rajbir Singh", role: "Tech Coordinator", photo: "/images/coordinators/rajbir-singh.webp" },
  { name: "Tharunesh", role: "Design Coordinator", photo: "/images/coordinators/tharunesh.webp" },
  { name: "Piyush", role: "Operations Coordinator", photo: "/images/coordinators/piyush.webp" },
  { name: "Aditya Jadhav", role: "AI and Automation Coordinator", photo: "/images/coordinators/aditya-jadhav.webp" },
  { name: "Gopichand", role: "Tech Coordinator", photo: "/images/coordinators/gopichand.webp" },
  { name: "Pranav Kumar Dewangan", role: "Tech Coordinator", photo: "/images/coordinators/pranav-kumar-dewangan.webp" },
  { name: "Prathinga", role: "Operations and Strategy Coordinator", photo: "/images/coordinators/prathinga.webp" },
  { name: "Lenka Shervani", role: "Coordinator", photo: "/images/coordinators/lenka-shervani.webp" },
  { name: "Nethra", role: "Tech Coordinator", photo: "/images/coordinators/nethra.webp" },
  { name: "Joliene", role: "AI and Automation Coordinator", photo: "/images/coordinators/joliene.webp" },
  { name: "Harini T", role: "Tech Coordinator", photo: "/images/coordinators/harini-t.webp" },
  { name: "S. Dharsan", role: "Operations Coordinator", photo: "/images/coordinators/s-dharsan.webp" },
  { name: "Shreethillai Ganesh S", role: "Tech Coordinator", photo: "/images/coordinators/shreethillai-ganesh-s.webp" },
  { name: "Mithun Sai", role: "Tech Coordinator", photo: "/images/coordinators/mithun-sai.webp" },
  { name: "Aarabh", role: "Design Coordinator", photo: "/images/coordinators/aarabh.webp" },
  { name: "Niharika", role: "Operations Coordinator", photo: "/images/coordinators/niharika.webp" },
  { name: "Kausthubh Nikam", role: "AI and Automation Coordinator", photo: "/images/coordinators/kausthubh-nikam.webp" },
  { name: "Kanak Anil Malpani", role: "Tech Coordinator", photo: "/images/coordinators/kanak-anil-malpani.webp" },
  { name: "Aruna H", role: "Operations Coordinator", photo: "/images/coordinators/aruna-h.webp" },
  { name: "Harjit V", role: "Operations Coordinator", photo: "/images/coordinators/harjit-v.webp" },
  { name: "Jathin", role: "Operations Coordinator", photo: "/images/coordinators/jathin.webp" },
  { name: "Anvay Bendre", role: "AI and Automation Coordinator", photo: "/images/coordinators/anvay-bendre.webp" },
  { name: "Saishama", role: "Design Coordinator", photo: "/images/coordinators/saishama.webp" },
];
