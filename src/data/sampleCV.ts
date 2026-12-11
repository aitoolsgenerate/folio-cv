import type { AccentColorId, CVData, TemplateId } from "../types/cv";

export const SAMPLE_PORTRAIT_URL =
  "/src/assets/images/candidate_studio_headshot_1796987659875.jpg";

export const ACCENT_COLORS: Record<
  AccentColorId,
  { label: string; hex: string; softBg: string; border: string }
> = {
  charcoal: {
    label: "Charcoal",
    hex: "#18181B",
    softBg: "#F4F4F5",
    border: "#D4D4D8",
  },
  navy: {
    label: "Deep Navy",
    hex: "#1E3A5F",
    softBg: "#EFF6FF",
    border: "#BFDBFE",
  },
  cobalt: {
    label: "Cobalt",
    hex: "#1D4ED8",
    softBg: "#EFF6FF",
    border: "#BFDBFE",
  },
  forest: {
    label: "Forest",
    hex: "#14532D",
    softBg: "#F0FDF4",
    border: "#BBF7D0",
  },
  burgundy: {
    label: "Burgundy",
    hex: "#7F1D1D",
    softBg: "#FEF2F2",
    border: "#FECACA",
  },
};

export const TEMPLATE_OPTIONS: Array<{
  id: TemplateId;
  label: string;
  subtitle: string;
}> = [
  { id: "executive", label: "Executive", subtitle: "Structured 2-column" },
  { id: "classic", label: "Editorial", subtitle: "Serif monograph" },
  { id: "swiss", label: "Swiss Grid", subtitle: "Minimalist ATS" },
  { id: "sidebar", label: "Photo Sidebar", subtitle: "Portrait layout" },
];

export const SAMPLE_CV: CVData = {
  personal: {
    fullName: "Maya Alverez",
    jobTitle: "Senior Product Engineer",
    email: "maya.alverez@example.com",
    phone: "+1 (415) 890-4218",
    location: "San Francisco, CA",
    website: "mayaalverez.dev",
    linkedin: "linkedin.com/in/maya-alverez",
    photoUrl: SAMPLE_PORTRAIT_URL,
    showPhoto: true,
  },
  summary:
    "Senior Product Engineer with 7+ years designing and scaling high-throughput web applications, design systems, and AI-assisted workflows. Led cross-functional squads at B2B SaaS startups from seed to Series C, improving onboarding conversion by 34% and reducing p95 UI latency below 90ms.",
  experience: [
    {
      id: "exp-1",
      company: "Linearity Cloud",
      role: "Staff Frontend Engineer",
      location: "San Francisco, CA",
      startDate: "2023",
      endDate: "Present",
      current: true,
      bullets: [
        "Architected a unified TypeScript & React component library adopted across 6 product teams, cutting UI delivery cycles by 40%.",
        "Led real-time collaborative canvas optimizations using Web Workers and virtualized rendering, sustaining 60fps on 10k+ node workspaces.",
        "Mentored 5 mid-level engineers through bi-weekly design reviews, RFC authorship, and automated accessibility testing.",
      ],
    },
    {
      id: "exp-2",
      company: "Northstar Analytics",
      role: "Senior Software Engineer",
      location: "Austin, TX",
      startDate: "2020",
      endDate: "2023",
      current: false,
      bullets: [
        "Built an interactive SQL & natural-language query studio serving 18,000+ daily active analysts with zero critical regressions.",
        "Reduced bundle size by 48% via route-level code splitting and server-side query caching, lifting self-serve activation by 22%.",
        "Partnered directly with enterprise customers to ship SOC2-compliant audit exports and role-based workspace permissions.",
      ],
    },
    {
      id: "exp-3",
      company: "Fieldwork Studio",
      role: "Frontend Engineer",
      location: "Seattle, WA",
      startDate: "2018",
      endDate: "2020",
      current: false,
      bullets: [
        "Engineered responsive editorial publishing tools and custom rich-text workflows for 40+ digital media clients.",
        "Established automated Playwright visual regression pipelines, decreasing post-release hotfixes by 60%.",
      ],
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "University of Washington",
      degree: "B.S. in Computer Science & Human-Centered Design",
      location: "Seattle, WA",
      year: "2018",
      details: "Magna Cum Laude · Dean's List",
    },
  ],
  skills: [
    "TypeScript",
    "React 19",
    "Next.js",
    "Node.js",
    "Design Systems",
    "GraphQL",
    "PostgreSQL",
    "Tailwind CSS",
    "Web Performance",
    "Playwright",
  ],
  languages: ["English (Native)", "Spanish (Professional)"],
  projects: [
    {
      id: "proj-1",
      name: "PrintCraft Open Schema",
      subtitle: "Open-source A4 layout engine",
      year: "2025",
      description:
        "Published a lightweight browser-to-PDF layout toolkit with 2.4k GitHub stars, enabling pixel-exact typography across Chromium print engines.",
    },
  ],
};

export const EMPTY_CV: CVData = {
  personal: {
    fullName: "",
    jobTitle: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    linkedin: "",
    photoUrl: "",
    showPhoto: false,
  },
  summary: "",
  experience: [
    {
      id: "exp-empty-1",
      company: "",
      role: "",
      location: "",
      startDate: "",
      endDate: "",
      current: false,
      bullets: [""],
    },
  ],
  education: [
    {
      id: "edu-empty-1",
      institution: "",
      degree: "",
      location: "",
      year: "",
      details: "",
    },
  ],
  skills: [],
  languages: [],
  projects: [],
};
