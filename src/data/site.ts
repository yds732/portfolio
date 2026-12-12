// All of the site's content lives in this file.
// Edit it, commit and push, and Vercel redeploys the site.

export const site = {
  name: "Yiwen Daphne Shu",
  tagline: "MEng Engineering student at the University of Cambridge",
  intro:
    "I build robots, simulations and physical prototypes, from multi-robot fleets in NVIDIA Isaac Sim to acoustic resonators and Arduino gadgets. I have a strong interest in physical AI and want to work on robots that learn to act in the real world.",
  // small line beside the name in the header
  headerTag: "engineering student · robot builder",
  location: "Cambridge, UK",
  email: "ys732@cam.ac.uk",
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/daphne-yiwen-shu-aa613a247" },
    { label: "GitHub", url: "https://github.com/yds732" },
  ],
};

export const about = [
  "I'm a second-year General Engineering student at Cambridge, where I won the Structural Design Coursework Prize in 2026. I like work that moves between the screen and the workshop: modelling something in CAD or simulation, then building it, testing it and iterating.",
  "Lately that has meant robotics and AI. I lead a bio-inspired robotics project at Cambridge University Robotics, I'm building a leader–follower robotic arm, and I've competed in several hackathons, including a first place at EduX. Outside engineering I'm a technical director at the ADC Theatre and run communications for the Queens' Entrepreneurship Society.",
];

export type Project = {
  title: string;
  context: string;
  summary: string;
  tags: string[];
  year: string;
  link?: string;
  image?: string; // put images in public/projects/ and use "/projects/name.jpg"
  imageAlt?: string;
  // extra photos shown as thumbnails under the main image in the project view
  photos?: { src: string; alt: string }[];
  // a video (MP4) shown in the project view; `image` is used as its poster
  video?: string;
  videoSilent?: boolean; // plays muted on a loop, like a GIF, with no sound track
};

export const projects: Project[] = [
  {
    title: "Offshore rig inspection & repair robot fleet",
    context: "Agentverse 2026 Hackathon · Robotics track",
    summary:
      "A photoreal offshore oil rig in NVIDIA Isaac Sim for a multi-robot inspection and repair fleet, built in a team of five. I worked on perception, inverse-kinematics arm control and force-limited contact, and designed Gemini safety tooling. RL control reached 93% success against Gemini's 37%, with decisions about 100,000× faster.",
    tags: ["Isaac Sim", "Reinforcement learning", "Gemini", "IK"],
    year: "2026",
  },
  {
    title: "ECHO",
    context: "EduX Hackathon · 1st place overall and Track 4 winner",
    summary:
      "A VR game that teaches AI ethics. I created the 3D assets in Manifest and prototyped the game with AI-assisted coding.",
    tags: ["VR", "3D assets", "Game design"],
    year: "2026",
    image: "/projects/echo-demo.jpg",
    imageAlt: "Our team demoing ECHO on a VR headset at the EduX Hackathon",
    photos: [
      { src: "/projects/echo-trophy.jpg", alt: "The 2026 UK EduX Hackathon Champion trophy" },
      { src: "/projects/echo-team.jpg", alt: "Me and a teammate at the EduX Hackathon" },
    ],
  },
  {
    title: "Structural design coursework",
    context: "Cambridge Engineering · Structural Design Coursework Prize",
    summary:
      "Designed and built a lightweight structure as a team, then load-tested it on the rig in the structures lab. Our design won the Structural Design Coursework Prize.",
    tags: ["Structural design", "Load testing", "Prototyping"],
    year: "2026",
    image: "/projects/structural-load-test.jpg",
    imageAlt: "Our structure under load on the test rig",
    video: "/projects/structural-load-test.mp4",
  },
  {
    title: "Helmholtz resonators for noise control",
    context: "Mechanical Engineering Intern · Innova Nanojet Tech.",
    summary:
      "Investigated noise and vibration sources with ANSYS Harmonic Acoustics, then designed, optimised and validated Helmholtz resonators with porous absorption to maximise transmission loss.",
    tags: ["ANSYS", "Acoustics", "Optimisation"],
    year: "2026",
  },
  {
    title: "The Cat Cycle",
    context: "CUES × MechSoc Arduino Hackathon",
    summary:
      "An app that plots washing-machine vibrations from sensors and alerts users, linking MATLAB and Arduino. I also modelled and 3D-printed a modular, customisable casing in Fusion 360.",
    tags: ["Arduino", "MATLAB", "Fusion 360", "3D printing"],
    year: "2026",
  },
  {
    title: "Leader–follower robotic arm (SO-101)",
    context: "Personal project · in progress",
    summary:
      "Building an SO-101 leader–follower arm pair, where a hand-moved leader arm drives a follower arm in real time.",
    tags: ["Robotics", "Teleoperation"],
    year: "2026",
  },
  {
    title: "Harmonograph",
    context: "Personal project · Golden Spanner Award",
    summary:
      "A three-pendulum drawing machine that traces harmonic patterns. It won the Golden Spanner Award and I presented it at the Tonbridge Science Conference.",
    tags: ["Mechanical design", "Woodwork"],
    year: "2024",
    image: "/projects/golden-spanner.jpg",
    imageAlt: "The Golden Spanner Award trophy",
    video: "/projects/golden-spanner.mp4",
    videoSilent: true,
  },
  {
    title: "Houseplant self-irrigation system",
    context: "EPQ artefact · A*",
    summary:
      "A Raspberry Pi irrigation system with Python feedback control, housed in a custom laser-cut enclosure.",
    tags: ["Raspberry Pi", "Python", "Laser cutting"],
    year: "2024",
  },
];

export type Entry = {
  role: string;
  org: string;
  dates: string;
  detail: string;
};

export const experience: Entry[] = [
  {
    role: "Team Lead, Bio-inspired Robotics",
    org: "Cambridge University Robotics",
    dates: "Nov 2026 – now",
    detail: "Leading a student team on a bio-inspired robotics project.",
  },
  {
    role: "Mechanical Engineering Intern",
    org: "Innova Nanojet Tech.",
    dates: "Aug – Sep 2026",
    detail: "Acoustic modelling and Helmholtz resonator design for passive noise attenuation.",
  },
  {
    role: "Trading & Research Spring Week",
    org: "Jane Street",
    dates: "2026",
    detail: "Spring week programme in trading and research.",
  },
  {
    role: "Participant",
    org: "Huawei AI Hackathon",
    dates: "Oct 2026 – now",
    detail: "Training and fine-tuning a DeepSeek agent's decision-making across a 48-month simulated job.",
  },
  {
    role: "Mechanical Lead",
    org: "FIRST Tech Challenge · National Finalist",
    dates: "2023 – 2025",
    detail: "Led mechanical design and iterative prototyping in Fusion 360, from planning to competition.",
  },
  {
    role: "Design Intern",
    org: "OrganLike",
    dates: "2023 – 2024",
    detail: "Designed packaging and modelled moulds for artificial arteries and organs in Blender and Fusion 360.",
  },
];

export const leadership: Entry[] = [
  {
    role: "Technical Director",
    org: "ADC Theatre",
    dates: "2025 – now",
    detail: "Technical director for three main shows; toured five venues in four countries with the European Theatre Group.",
  },
  {
    role: "Communications & Marketing Head",
    org: "Queens' Entrepreneurship Society",
    dates: "2026 – now",
    detail: "Led a full rebrand that tripled social media followers; run the weekly newsletter and events.",
  },
];

export const education: Entry[] = [
  {
    role: "MEng, General Engineering",
    org: "University of Cambridge",
    dates: "2025 – 2029",
    detail: "Second year. First-year result 2:1. Structural Design Coursework Prize (2026).",
  },
  {
    role: "A-levels",
    org: "Westminster School, London",
    dates: "2023 – 2025",
    detail: "Physics A*, Chemistry A*, Mathematics A*, Further Mathematics; EPQ A*. Computer Science Prize (2024, 2025).",
  },
];

export const skills: { group: string; items: string[] }[] = [
  { group: "Robotics & AI", items: ["NVIDIA Isaac Sim", "State machines", "LLM APIs (Gemini)", "AI agents"] },
  { group: "CAD & simulation", items: ["Fusion 360", "SOLIDWORKS", "Onshape", "ANSYS Harmonic Acoustics"] },
  { group: "Code & hardware", items: ["Python", "MATLAB", "Arduino", "Raspberry Pi", "Sensors", "JavaScript"] },
  { group: "Making", items: ["Iterative prototyping", "3D printing", "Laser cutting", "Carpentry"] },
];

export const awards = [
  "1st Place, EduX Hackathon (2026)",
  "Structural Design Coursework Prize, Cambridge (2026)",
  "Senior Physics Challenge Gold (2025)",
  "BMO1 Merit (2023, 2025)",
  "Royal Society of Chemistry Olympiad Gold (2024)",
  "Golden Spanner Award (2024)",
];

// Quote spaces. The first one sits under the intro; add a second and it
// appears after the projects. Swap the filler for your own any time.
export type Quote = { text: string; by: string; link?: string };

export const quotes: Quote[] = [
  {
    text: "What I cannot create, I do not understand.",
    by: "Richard Feynman",
  },
];

// Gallery page (/gallery). Put photos in public/gallery/ and set
// src: "/gallery/name.jpg". Until then each entry shows a placeholder tile.
// ratio is width / height (e.g. 4/5 portrait, 3/2 landscape).
export type Photo = { src?: string; alt: string; ratio: number; tone: [string, string] };

export const gallery: Photo[] = [
  { src: "/projects/echo-demo.jpg", alt: "Demoing ECHO in VR at the EduX Hackathon", ratio: 3 / 2, tone: ["#c98a55", "#7a3f16"] },
  { src: "/projects/echo-trophy.jpg", alt: "2026 UK EduX Hackathon Champion trophy", ratio: 1165 / 1800, tone: ["#c98a55", "#7a3f16"] },
  { src: "/projects/echo-team.jpg", alt: "With a teammate at the EduX Hackathon", ratio: 3 / 2, tone: ["#c98a55", "#7a3f16"] },
  { alt: "Placeholder", ratio: 4 / 5, tone: ["#c98a55", "#7a3f16"] },
  { alt: "Placeholder", ratio: 3 / 2, tone: ["#8fa2bd", "#3c4a5c"] },
  { alt: "Placeholder", ratio: 1, tone: ["#efc57a", "#b0602a"] },
  { alt: "Placeholder", ratio: 2 / 3, tone: ["#d9c7b2", "#8a7663"] },
  { alt: "Placeholder", ratio: 4 / 5, tone: ["#6f84a3", "#1e2733"] },
  { alt: "Placeholder", ratio: 3 / 2, tone: ["#e3a85a", "#8a4519"] },
  { alt: "Placeholder", ratio: 1, tone: ["#b7c4d6", "#4a5868"] },
  { alt: "Placeholder", ratio: 4 / 5, tone: ["#d4a77c", "#6b4126"] },
  { alt: "Placeholder", ratio: 3 / 2, tone: ["#ece0d1", "#a8957f"] },
  { alt: "Placeholder", ratio: 2 / 3, tone: ["#7d8fa6", "#2f3c4c"] },
  { alt: "Placeholder", ratio: 1, tone: ["#f0b85a", "#a0521d"] },
  { alt: "Placeholder", ratio: 4 / 5, tone: ["#a9b6c6", "#56657a"] },
];
