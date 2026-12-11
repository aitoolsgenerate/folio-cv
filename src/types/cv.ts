export type TemplateId = "executive" | "classic" | "swiss" | "sidebar";

export type AccentColorId = "charcoal" | "navy" | "cobalt" | "forest" | "burgundy";

export type StudioTab = "editor" | "tailor" | "review" | "cover-letter";

export interface PersonalInfo {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  photoUrl: string;
  showPhoto: boolean;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  location: string;
  year: string;
  details: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  subtitle: string;
  year: string;
  description: string;
}

export interface CVData {
  personal: PersonalInfo;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: string[];
  languages: string[];
  projects: ProjectItem[];
}

export interface JobTailorResult {
  alignmentNote: string;
  missingKeywords: string[];
  tailoredSummary: string;
  experienceUpgrades: Array<{
    id: string;
    roleTitle: string;
    company: string;
    improvedBullets: string[];
  }>;
}

export interface CVAnalysisResult {
  overallImpression: string;
  strengths: string[];
  improvements: string[];
  atsChecklist: Array<{
    label: string;
    passed: boolean;
    note: string;
  }>;
}
