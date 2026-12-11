export type TemplateId =
  | "executive"
  | "classic"
  | "swiss"
  | "sidebar"
  | "academic"
  | "creative";

export type AccentColorId =
  | "charcoal"
  | "navy"
  | "cobalt"
  | "forest"
  | "burgundy";

export type StudioTab = "editor" | "tailor" | "review" | "cover-letter";

export type TextDirection = "ltr" | "rtl";

export type RolePresetId =
  | "experienced"
  | "graduate"
  | "student"
  | "teacher"
  | "it"
  | "business"
  | "creative";

export interface SocialLinkItem {
  id: string;
  platform: string;
  url: string;
}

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

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
  credentialId: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  subtitle: string;
  year: string;
  link: string;
  description: string;
}

export interface AwardItem {
  id: string;
  title: string;
  issuer: string;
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
  certifications: CertificationItem[];
  projects: ProjectItem[];
  awards: AwardItem[];
  socialLinks: SocialLinkItem[];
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
