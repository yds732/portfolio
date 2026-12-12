// All of the site's content lives in this file.
// Edit it, commit and push, and Vercel redeploys the site.

export const site = {
  name: "Yiwen Daphne Shu",
  tagline: "MEng Engineering student at the University of Cambridge",
  intro:
    "I build robots, simulations and physical prototypes, from multi-robot fleets in NVIDIA Isaac Sim to acoustic resonators and Arduino gadgets. I have a strong interest in physical AI and want to work on robots that learn to act in the real world.",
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
    image: "/projects/harmonograph.jpg",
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
  detail?: string;
  bullets?: string[];
  link?: { label: string; url: string };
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
  {
    role: "Webmaster",
    org: "CUWES",
    dates: "Mar 2026 – now",
    bullets: [
      "Redesigned the website's look and UI, which had been out of date for two years.",
      "Keep the site updated and maintained.",
      "Rebuilt the graphics in code (CSS) instead of widgets so the site loads faster.",
    ],
    link: { label: "CUWES website", url: "https://cuwes.soc.srcf.net" },
  },
  {
    role: "Event Officer",
    org: "Cambridge University Engineering Society (CUES)",
    dates: "Jun 2026 – now",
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

// Awards. Add `media` to show photos or videos under an award:
// photos open full-size when clicked; a video with `silent: true` loops with no sound.
export type Media =
  | { type: "image"; src: string; alt: string }
  | { type: "video"; src: string; poster: string; alt: string; silent?: boolean };

export const awards: { title: string; note?: string; media?: Media[] }[] = [
  {
    title: "1st Place, EduX Hackathon (2026)",
    note: "Overall champion and Track 4 winner with ECHO, a VR game that teaches AI ethics.",
    media: [
      { type: "image", src: "/awards/edux-demo.jpg", alt: "Our team demoing ECHO on a VR headset at the EduX Hackathon" },
      { type: "image", src: "/awards/edux-trophy.jpg", alt: "The 2026 UK EduX Hackathon Champion trophy" },
      { type: "image", src: "/awards/edux-team.jpg", alt: "Me and a teammate at the EduX Hackathon" },
    ],
  },
  {
    title: "Structural Design Coursework Prize, Cambridge (2026)",
    media: [
      { type: "video", src: "/awards/structural-load-test.mp4", poster: "/awards/structural-load-test.jpg", alt: "Our structure being load-tested on the rig in the structures lab" },
    ],
  },
  { title: "Senior Physics Challenge Gold (2025)" },
  { title: "BMO1 Merit (2023, 2025)" },
  { title: "Royal Society of Chemistry Olympiad Gold (2024)" },
  {
    title: "Golden Spanner Award (2024)",
    note: "For the harmonograph, a three-pendulum drawing machine.",
    media: [
      { type: "video", src: "/awards/golden-spanner.mp4", poster: "/awards/golden-spanner.jpg", alt: "The Golden Spanner Award trophy", silent: true },
    ],
  },
];


// Gallery page (/gallery). Put photos in public/gallery/ and add a line here.
// ratio is width / height. For a video, `src` is its still and `video` the MP4;
// it plays silently on a loop. Leave out `src` to show a placeholder tile.
export const galleryTags = [
  { id: "ceramics", label: "Ceramics" },
  { id: "photography", label: "Photography" },
  { id: "cooking", label: "Cooking" },
  { id: "projects", label: "Projects" },
  { id: "theatre", label: "Theatre sets" },
] as const;
export type GalleryTag = (typeof galleryTags)[number]["id"];
// tag picks which filter button shows the photo
export type Photo = { src?: string; video?: string; alt: string; ratio: number; tag: GalleryTag; tone?: [string, string] };

export const gallery: Photo[] = [
  { src: "/gallery/g01.jpg", tag: "ceramics", alt: "Glazed ceramic cups", ratio: 1200 / 1600 },
  { src: "/gallery/g02.jpg", tag: "theatre", alt: "MEDEA set piece in the workshop", ratio: 1600 / 1200 },
  { src: "/gallery/g03.jpg", tag: "theatre", alt: "Painted panel", ratio: 1200 / 1600 },
  { src: "/gallery/g04.jpg", tag: "projects", alt: "Truss model on a workbench", ratio: 1600 / 1200 },
  { src: "/gallery/g05.jpg", tag: "theatre", alt: "Theatre stage set", ratio: 1600 / 1200 },
  { src: "/gallery/g06.jpg", tag: "cooking", alt: "Tray of bakes", ratio: 1600 / 1200 },
  { src: "/gallery/g07.jpg", tag: "projects", alt: "Steel truss structures", ratio: 1200 / 1600 },
  { src: "/gallery/g08.jpg", tag: "theatre", alt: "Stage under blue light", ratio: 1200 / 1600 },
  { src: "/gallery/g09.jpg", tag: "ceramics", alt: "Freshly thrown pots", ratio: 1200 / 1600 },
  { src: "/gallery/g10.jpg", tag: "cooking", alt: "Bowl of food", ratio: 1200 / 1600 },
  { src: "/gallery/g11.jpg", tag: "ceramics", alt: "Holding a freshly thrown bowl", ratio: 1200 / 1600 },
  { src: "/gallery/g12.jpg", tag: "ceramics", alt: "Pots drying on a table", ratio: 1600 / 1200 },
  { src: "/gallery/g13.jpg", tag: "cooking", alt: "Lunch spread", ratio: 1600 / 1200 },
  { src: "/gallery/g14.jpg", tag: "cooking", alt: "Pastries on a cooling rack", ratio: 900 / 1600 },
  { src: "/gallery/g15.jpg", tag: "cooking", alt: "Dog eyeing breakfast", ratio: 1200 / 1600 },
  { src: "/gallery/g16.jpg", tag: "photography", alt: "Bamboo forest", ratio: 1600 / 901 },
  { src: "/gallery/g17.jpg", tag: "photography", alt: "Waving on a train", ratio: 1600 / 1067 },
  { src: "/gallery/g18.jpg", tag: "photography", alt: "Red bridge over a river", ratio: 1600 / 901 },
  { src: "/gallery/g19.jpg", tag: "photography", alt: "Wooden prayer plaques", ratio: 1600 / 1067 },
  { src: "/gallery/g20.jpg", tag: "photography", alt: "Festival float and street clock", ratio: 1600 / 1067 },
  { src: "/gallery/g21.jpg", tag: "photography", alt: "On a rowing boat", ratio: 1200 / 1600 },
  { src: "/gallery/g22.jpg", tag: "photography", alt: "Sitting in an arched window", ratio: 1200 / 1600 },
  { src: "/gallery/g23.jpg", tag: "cooking", alt: "Porridge with fruit", ratio: 1200 / 1600 },
  { src: "/gallery/g24.jpg", tag: "photography", video: "/gallery/g24.mp4", alt: "Sunset from a train window", ratio: 9 / 16 },
  { src: "/gallery/g25.jpg", tag: "theatre", alt: "Building a set flat", ratio: 900 / 1600 },
  { src: "/gallery/g26.jpg", tag: "theatre", alt: "Building a set", ratio: 1440 / 1080 },
  { src: "/gallery/g27.jpg", tag: "theatre", alt: "Set construction", ratio: 1600 / 1200 },
  { src: "/gallery/g28.jpg", tag: "theatre", alt: "Painted backdrop", ratio: 1024 / 768 },
  { src: "/gallery/g29.jpg", tag: "cooking", alt: "Berry layer cake", ratio: 1200 / 1600 },
  { src: "/gallery/g30.jpg", tag: "projects", alt: "Team at a hackathon table", ratio: 1600 / 1067 },
  { src: "/gallery/g31.jpg", tag: "ceramics", video: "/gallery/g31.mp4", alt: "Throwing on the wheel", ratio: 9 / 16 },
  { src: "/gallery/g32.jpg", tag: "cooking", alt: "Tray of homemade biscuits", ratio: 1600 / 1200 },
  { src: "/gallery/g33.jpg", tag: "photography", alt: "Sunset over the rooftops", ratio: 1600 / 1200 },
  { src: "/gallery/g34.jpg", tag: "photography", alt: "Friends by a lake", ratio: 1600 / 1200 },
  { src: "/gallery/g35.jpg", tag: "theatre", alt: "Cast photo on stage", ratio: 720 / 540 },
  { src: "/gallery/g36.jpg", tag: "photography", alt: "Fireworks over the water", ratio: 900 / 1600 },
  { src: "/gallery/g37.jpg", tag: "photography", alt: "Above the clouds on a mountain ridge", ratio: 1200 / 1600 },
  { src: "/gallery/g38.jpg", tag: "photography", video: "/gallery/g38.mp4", alt: "Orchid on the windowsill", ratio: 722 / 1280 },
  { src: "/gallery/g39.jpg", tag: "projects", video: "/gallery/g39.mp4", alt: "Harmonograph in the workshop", ratio: 720 / 1280 },
  { src: "/gallery/g40.jpg", tag: "theatre", alt: "3D model of a stage set", ratio: 708 / 338 },
  { src: "/gallery/g41.jpg", tag: "projects", alt: "Receiving a prize", ratio: 836 / 1108 },
  { src: "/gallery/g42.jpg", tag: "photography", video: "/gallery/g42.mp4", alt: "Orchid time-lapse", ratio: 870 / 1280 },
  { src: "/gallery/g43.jpg", tag: "projects", alt: "Robot parts on the workbench", ratio: 1200 / 1600 },
  { src: "/gallery/g44.jpg", tag: "projects", alt: "FIRST Tech Challenge robot", ratio: 900 / 1600 },
  { src: "/gallery/g45.jpg", tag: "projects", alt: "Harmonograph on display", ratio: 1206 / 1595 },
  { src: "/gallery/g46.jpg", tag: "photography", alt: "Fog in the valley", ratio: 1200 / 1600 },
  { src: "/awards/edux-demo.jpg", tag: "projects", alt: "Demoing ECHO in VR at the EduX Hackathon", ratio: 3 / 2 },
  { src: "/awards/edux-trophy.jpg", tag: "projects", alt: "2026 UK EduX Hackathon Champion trophy", ratio: 1165 / 1800 },
  { src: "/awards/edux-team.jpg", tag: "projects", alt: "With a teammate at the EduX Hackathon", ratio: 3 / 2 },
];
