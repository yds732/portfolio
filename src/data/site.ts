// All of the site's content lives in this file.
// Replace the placeholder text in [square brackets] with your own.

export const site = {
  name: "[Your Name]",
  tagline: "Engineering student at the University of Cambridge",
  intro:
    "[One or two sentences about what you build and what you're interested in, e.g. robotics, structures, energy systems, embedded software.]",
  location: "Cambridge, UK",
  email: "you@example.com",
  cvUrl: "/cv.pdf", // put your CV in public/cv.pdf
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/your-profile" },
    { label: "GitHub", url: "https://github.com/yds732" },
  ],
};

export const about = [
  "[A short paragraph about you: your course and year, what drew you to engineering, and the kind of problems you like working on.]",
  "[A second paragraph about what you're looking for next, e.g. summer internships in a particular field, research, or collaborations.]",
];

export type Project = {
  title: string;
  summary: string;
  tags: string[];
  year: string;
  link?: string;
  image?: string; // put images in public/projects/ and use "/projects/name.jpg"
};

export const projects: Project[] = [
  {
    title: "[Project one]",
    summary:
      "[Two or three sentences: the problem, what you designed or built, and the result. Numbers help, e.g. '30% lighter than the baseline'.]",
    tags: ["CAD", "FEA", "Prototyping"],
    year: "2026",
  },
  {
    title: "[Project two]",
    summary:
      "[Two or three sentences: the problem, what you designed or built, and the result.]",
    tags: ["Python", "Control", "Arduino"],
    year: "2026",
  },
  {
    title: "[Project three]",
    summary:
      "[Two or three sentences: the problem, what you designed or built, and the result.]",
    tags: ["MATLAB", "Simulation"],
    year: "2025",
  },
  {
    title: "[Project four]",
    summary:
      "[Two or three sentences: the problem, what you designed or built, and the result.]",
    tags: ["Team project", "Testing"],
    year: "2025",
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
    role: "[Role, e.g. Engineering Intern]",
    org: "[Company]",
    dates: "[Summer 2026]",
    detail: "[One line on what you worked on and the outcome.]",
  },
  {
    role: "[Role, e.g. Member, Formula Student team]",
    org: "[Society or team]",
    dates: "[2025 – present]",
    detail: "[One line on your responsibilities.]",
  },
];

export const education: Entry[] = [
  {
    role: "MEng Engineering",
    org: "University of Cambridge",
    dates: "[2024 – 2028]",
    detail: "[Specialisation, notable modules or results.]",
  },
];

export const skills = [
  "[SolidWorks]",
  "[Python]",
  "[MATLAB]",
  "[C / C++]",
  "[ANSYS]",
  "[Machining]",
  "[LaTeX]",
];
