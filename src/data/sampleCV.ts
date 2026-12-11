import samplePortraitImg from "../assets/images/candidate_studio_headshot_1796987659875.jpg";
import type {
  AccentColorId,
  CVData,
  RolePresetId,
  TemplateId,
} from "../types/cv";

export const SAMPLE_PORTRAIT_URL = samplePortraitImg;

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
  { id: "executive", label: "Executive", subtitle: "Business & Experienced" },
  { id: "classic", label: "Editorial", subtitle: "Teachers & Publishing" },
  { id: "swiss", label: "Swiss Grid", subtitle: "IT & Engineering ATS" },
  { id: "sidebar", label: "Photo Sidebar", subtitle: "Portrait layout" },
  { id: "academic", label: "Graduate", subtitle: "Students & Fresh Grads" },
  { id: "creative", label: "Creative", subtitle: "Design & Media" },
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
  certifications: [
    {
      id: "cert-1",
      name: "AWS Certified Solutions Architect – Associate",
      issuer: "Amazon Web Services",
      year: "2024",
      credentialId: "AWS-ASA-84920",
    },
  ],
  projects: [
    {
      id: "proj-1",
      name: "PrintCraft Open Schema",
      subtitle: "Open-source A4 layout engine",
      year: "2025",
      link: "github.com/maya-alverez/printcraft",
      description:
        "Published a lightweight browser-to-PDF layout toolkit with 2.4k GitHub stars, enabling pixel-exact typography across Chromium print engines.",
    },
  ],
  awards: [
    {
      id: "award-1",
      title: "Engineering Excellence Award",
      issuer: "Linearity Cloud",
      year: "2024",
      description:
        "Recognized for leading the zero-downtime migration of the core collaborative workspace.",
    },
  ],
  socialLinks: [
    {
      id: "soc-1",
      platform: "GitHub",
      url: "github.com/maya-alverez",
    },
  ],
};

export const ROLE_PRESETS: Array<{
  id: RolePresetId;
  label: string;
  recommendedTemplate: TemplateId;
  data: CVData;
}> = [
  {
    id: "experienced",
    label: "Experienced Tech Lead",
    recommendedTemplate: "executive",
    data: SAMPLE_CV,
  },
  {
    id: "graduate",
    label: "Fresh Graduate",
    recommendedTemplate: "academic",
    data: {
      personal: {
        fullName: "Hamza Tariq",
        jobTitle: "Junior Software Engineer",
        email: "hamza.tariq@example.com",
        phone: "+92 300 4128901",
        location: "Lahore, Pakistan",
        website: "hamzatariq.dev",
        linkedin: "linkedin.com/in/hamza-tariq",
        photoUrl: "",
        showPhoto: false,
      },
      summary:
        "Computer Science graduate (3.78 CGPA) with hands-on internship experience building full-stack React and Node.js applications. Winner of the National Collegiate Hackathon 2025; eager to contribute clean, well-tested code in an agile product team.",
      experience: [
        {
          id: "grad-exp-1",
          company: "KiteLabs Digital",
          role: "Software Engineering Intern",
          location: "Lahore, Pakistan",
          startDate: "Jun 2025",
          endDate: "Sep 2025",
          current: false,
          bullets: [
            "Built reusable customer onboarding forms in React and TypeScript, reducing form abandonment by 18% during QA testing.",
            "Integrated REST endpoints with Express and PostgreSQL, adding automated Jest unit tests for 90% route coverage.",
          ],
        },
      ],
      education: [
        {
          id: "grad-edu-1",
          institution: "FAST-NUCES Lahore",
          degree: "B.S. in Computer Science",
          location: "Lahore, Pakistan",
          year: "2026",
          details: "CGPA: 3.78 / 4.00 · Rector's Honor Roll",
        },
      ],
      skills: [
        "JavaScript",
        "TypeScript",
        "React",
        "Node.js",
        "PostgreSQL",
        "Git",
        "REST APIs",
        "Tailwind CSS",
      ],
      languages: ["English (Fluent)", "Urdu (Native)"],
      certifications: [
        {
          id: "grad-cert-1",
          name: "Meta Front-End Developer Professional Certificate",
          issuer: "Coursera / Meta",
          year: "2025",
          credentialId: "META-FE-9021",
        },
      ],
      projects: [
        {
          id: "grad-proj-1",
          name: "CampusTransit Live Tracker",
          subtitle: "Final Year Capstone Project",
          year: "2026",
          link: "github.com/hamzatariq/campustransit",
          description:
            "Developed a real-time university shuttle tracker used by 1,200+ students with live ETA updates and route alerts.",
        },
      ],
      awards: [
        {
          id: "grad-award-1",
          title: "1st Place — National Collegiate Hackathon",
          issuer: "HEC & Ignite",
          year: "2025",
          description: "Awarded top prize among 65 university teams for an accessible healthcare triage app.",
        },
      ],
      socialLinks: [
        { id: "grad-soc-1", platform: "GitHub", url: "github.com/hamzatariq" },
      ],
    },
  },
  {
    id: "student",
    label: "University Student",
    recommendedTemplate: "academic",
    data: {
      personal: {
        fullName: "Ayesha Siddiqui",
        jobTitle: "Undergraduate Business & Data Analytics Student",
        email: "ayesha.siddiqui@example.edu",
        phone: "+92 321 5541092",
        location: "Karachi, Pakistan",
        website: "",
        linkedin: "linkedin.com/in/ayesha-siddiqui",
        photoUrl: "",
        showPhoto: false,
      },
      summary:
        "Detail-oriented BBA (Analytics) junior seeking a summer 2027 analyst internship. Skilled in financial modeling, SQL, and dashboard reporting with leadership experience managing a 40-member student society.",
      experience: [
        {
          id: "stu-exp-1",
          company: "IBA Economics & Finance Society",
          role: "Director of Research & Publications",
          location: "Karachi, Pakistan",
          startDate: "2025",
          endDate: "Present",
          current: true,
          bullets: [
            "Co-authored quarterly macroeconomic briefing notes distributed to 800+ students and faculty subscribers.",
            "Organized an inter-university case competition with 12 corporate sponsors and 240 participants.",
          ],
        },
      ],
      education: [
        {
          id: "stu-edu-1",
          institution: "Institute of Business Administration (IBA)",
          degree: "BBA — Major in Business Analytics",
          location: "Karachi, Pakistan",
          year: "Expected 2027",
          details: "CGPA: 3.85 / 4.00 · Merit Scholarship Recipient",
        },
      ],
      skills: [
        "Excel Financial Modeling",
        "SQL",
        "Power BI",
        "Python (Pandas)",
        "Market Research",
        "Presentation Design",
      ],
      languages: ["English (Fluent)", "Urdu (Native)"],
      certifications: [
        {
          id: "stu-cert-1",
          name: "Google Data Analytics Certificate",
          issuer: "Coursera",
          year: "2025",
          credentialId: "GDA-4418",
        },
      ],
      projects: [
        {
          id: "stu-proj-1",
          name: "Retail Basket Margin Dashboard",
          subtitle: "Coursework Capstone",
          year: "2026",
          link: "",
          description:
            "Analyzed 45,000 POS transactions in SQL and Power BI to pinpoint seasonal discount leakage.",
        },
      ],
      awards: [
        {
          id: "stu-award-1",
          title: "Dean's Honor List",
          issuer: "IBA Karachi",
          year: "2025",
          description: "Top 5% academic standing across the Business School cohort.",
        },
      ],
      socialLinks: [],
    },
  },
  {
    id: "teacher",
    label: "Teacher / Educator",
    recommendedTemplate: "classic",
    data: {
      personal: {
        fullName: "Dr. Sarah Jenkins",
        jobTitle: "Senior English & Humanities Educator",
        email: "sarah.jenkins@example.edu",
        phone: "+44 7700 900412",
        location: "Manchester, UK",
        website: "",
        linkedin: "linkedin.com/in/sarah-jenkins-edu",
        photoUrl: "",
        showPhoto: false,
      },
      summary:
        "Dedicated Secondary & A-Level Educator with 9 years of experience designing inclusive humanities curricula, mentoring student writers, and raising exam pass rates by 19% through formative assessment strategies.",
      experience: [
        {
          id: "tch-exp-1",
          company: "Northbridge Grammar School",
          role: "Head of English Department",
          location: "Manchester, UK",
          startDate: "2021",
          endDate: "Present",
          current: true,
          bullets: [
            "Lead a department of 8 teachers serving 620 students across GCSE and A-Level English Literature tracks.",
            "Redesigned the academic writing rubric and peer-feedback workshops, lifting A*–B grades from 71% to 90% over 3 cohorts.",
            "Facilitate weekly reading intervention clinics for ESL learners and neurodivergent students.",
          ],
        },
        {
          id: "tch-exp-2",
          company: "Oakwood Academy",
          role: "English Teacher",
          location: "Leeds, UK",
          startDate: "2017",
          endDate: "2021",
          current: false,
          bullets: [
            "Taught 22 weekly contact hours covering modern literature, rhetoric, and critical media literacy.",
            "Coached the school debate team to two regional championship finals.",
          ],
        },
      ],
      education: [
        {
          id: "tch-edu-1",
          institution: "University of Manchester",
          degree: "M.Ed. in Curriculum & Pedagogy",
          location: "Manchester, UK",
          year: "2019",
          details: "Distinction",
        },
        {
          id: "tch-edu-2",
          institution: "University of Leeds",
          degree: "B.A. (Hons) in English Literature & PGCE",
          location: "Leeds, UK",
          year: "2017",
          details: "Qualified Teacher Status (QTS)",
        },
      ],
      skills: [
        "Curriculum Design",
        "Differentiated Instruction",
        "Formative Assessment",
        "ESL Literacy Support",
        "Department Leadership",
        "Google Classroom",
      ],
      languages: ["English (Native)", "French (Intermediate)"],
      certifications: [
        {
          id: "tch-cert-1",
          name: "Qualified Teacher Status (QTS)",
          issuer: "Department for Education",
          year: "2017",
          credentialId: "QTS-179204",
        },
      ],
      projects: [],
      awards: [
        {
          id: "tch-award-1",
          title: "Regional Educator of the Year Finalist",
          issuer: "Northern Teaching Trust",
          year: "2024",
          description: "Nominated for school-wide literacy initiatives.",
        },
      ],
      socialLinks: [],
    },
  },
  {
    id: "it",
    label: "IT & Cloud Engineer",
    recommendedTemplate: "swiss",
    data: {
      personal: {
        fullName: "Omar Farooq",
        jobTitle: "Cloud & DevOps Engineer",
        email: "omar.farooq@example.io",
        phone: "+971 50 482 1190",
        location: "Dubai, UAE",
        website: "omarfarooq.cloud",
        linkedin: "linkedin.com/in/omar-farooq-cloud",
        photoUrl: "",
        showPhoto: false,
      },
      summary:
        "DevOps & Site Reliability Engineer with 6 years automating multi-region Kubernetes clusters, Terraform IaC pipelines, and zero-trust observability stacks for fintech workloads handling 99.99% uptime SLAs.",
      experience: [
        {
          id: "it-exp-1",
          company: "PayGrid MENA",
          role: "Senior DevOps Engineer",
          location: "Dubai, UAE",
          startDate: "2022",
          endDate: "Present",
          current: true,
          bullets: [
            "Standardized Terraform modules across 4 AWS accounts, reducing new microservice provisioning from 3 days to 25 minutes.",
            "Cut monthly AWS compute spend by 31% ($14k/mo) using Karpenter autoscaling and Spot node pools.",
            "Implemented Prometheus, Grafana, and OpenTelemetry tracing, lowering mean time to resolution (MTTR) by 55%.",
          ],
        },
      ],
      education: [
        {
          id: "it-edu-1",
          institution: "NUST Islamabad",
          degree: "B.E. in Software Engineering",
          location: "Islamabad, Pakistan",
          year: "2019",
          details: "",
        },
      ],
      skills: [
        "AWS",
        "Kubernetes (EKS)",
        "Terraform",
        "Docker",
        "GitHub Actions",
        "Linux",
        "Go",
        "Prometheus & Grafana",
      ],
      languages: ["English (Fluent)", "Urdu (Native)", "Arabic (Basic)"],
      certifications: [
        {
          id: "it-cert-1",
          name: "Certified Kubernetes Administrator (CKA)",
          issuer: "CNCF",
          year: "2023",
          credentialId: "LF-CKA-9921",
        },
        {
          id: "it-cert-2",
          name: "HashiCorp Certified: Terraform Associate",
          issuer: "HashiCorp",
          year: "2023",
          credentialId: "HC-TF-4102",
        },
      ],
      projects: [],
      awards: [],
      socialLinks: [
        { id: "it-soc-1", platform: "GitHub", url: "github.com/omarfarooq-ops" },
      ],
    },
  },
  {
    id: "business",
    label: "Business & Operations",
    recommendedTemplate: "executive",
    data: {
      personal: {
        fullName: "Nadia Mansoor",
        jobTitle: "Operations & Growth Manager",
        email: "nadia.mansoor@example.com",
        phone: "+1 (646) 712-9930",
        location: "New York, NY",
        website: "",
        linkedin: "linkedin.com/in/nadia-mansoor",
        photoUrl: "",
        showPhoto: false,
      },
      summary:
        "Commercial Operations Manager with 8 years driving revenue operations, vendor negotiations, and P&L efficiency across B2B logistics and SaaS enterprises. Scaled regional fulfillment throughput by 42% while lowering unit costs.",
      experience: [
        {
          id: "biz-exp-1",
          company: "MetroFreight Logistics",
          role: "Operations Manager",
          location: "New York, NY",
          startDate: "2021",
          endDate: "Present",
          current: true,
          bullets: [
            "Directed a 28-person cross-functional operations team managing $18M in annual regional freight volume.",
            "Renegotiated carrier SLA contracts, delivering $640k in annual margin savings without compromising on-time delivery (98.4%).",
          ],
        },
      ],
      education: [
        {
          id: "biz-edu-1",
          institution: "NYU Stern School of Business",
          degree: "MBA — Strategy & Operations",
          location: "New York, NY",
          year: "2020",
          details: "",
        },
      ],
      skills: [
        "P&L Management",
        "Revenue Operations",
        "Supply Chain Strategy",
        "SQL & Looker",
        "Contract Negotiation",
        "OKR Planning",
      ],
      languages: ["English (Native)", "Urdu (Fluent)"],
      certifications: [
        {
          id: "biz-cert-1",
          name: "Lean Six Sigma Green Belt",
          issuer: "ASQ",
          year: "2022",
          credentialId: "LSS-GB-310",
        },
      ],
      projects: [],
      awards: [],
      socialLinks: [],
    },
  },
  {
    id: "creative",
    label: "Creative / Designer",
    recommendedTemplate: "creative",
    data: {
      personal: {
        fullName: "Zainab Raza",
        jobTitle: "Brand & Product Designer",
        email: "zainab@raza.studio",
        phone: "+44 7911 224810",
        location: "London, UK",
        website: "raza.studio",
        linkedin: "linkedin.com/in/zainab-raza-design",
        photoUrl: SAMPLE_PORTRAIT_URL,
        showPhoto: true,
      },
      summary:
        "Multidisciplinary Brand & Product Designer crafting visual identities, editorial web experiences, and multi-platform design systems for consumer technology and cultural brands.",
      experience: [
        {
          id: "cre-exp-1",
          company: "Monolith Creative",
          role: "Senior Brand & UI Designer",
          location: "London, UK",
          startDate: "2022",
          endDate: "Present",
          current: true,
          bullets: [
            "Led end-to-end rebrands and interactive web launches for 14 Series A/B technology clients across Europe.",
            "Built responsive Figma component tokens and motion prototypes that cut engineering handoff QA cycles by 35%.",
          ],
        },
      ],
      education: [
        {
          id: "cre-edu-1",
          institution: "University of the Arts London",
          degree: "B.A. (Hons) in Graphic Communication Design",
          location: "London, UK",
          year: "2020",
          details: "First Class Honours",
        },
      ],
      skills: [
        "Brand Identity",
        "Figma & Prototyping",
        "Typography",
        "Editorial Layout",
        "Design Systems",
        "Art Direction",
      ],
      languages: ["English (Native)", "Urdu (Native)"],
      certifications: [],
      projects: [
        {
          id: "cre-proj-1",
          name: "South Asian Type Archive",
          subtitle: "Curated bilingual typography exhibition",
          year: "2025",
          link: "raza.studio/type-archive",
          description:
            "Designed an interactive bilingual archive pairing Nastaliq calligraphy specimens with contemporary geometric sans.",
        },
      ],
      awards: [
        {
          id: "cre-award-1",
          title: "D&AD New Blood Pencil",
          issuer: "D&AD London",
          year: "2021",
          description: "Awarded for editorial packaging and digital storytelling.",
        },
      ],
      socialLinks: [
        { id: "cre-soc-1", platform: "Behance", url: "behance.net/zainabraza" },
        { id: "cre-soc-2", platform: "Dribbble", url: "dribbble.com/zainabraza" },
      ],
    },
  },
];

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
  certifications: [],
  projects: [],
  awards: [],
  socialLinks: [],
};
