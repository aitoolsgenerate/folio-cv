export type TemplateId =
  | "simple-classic"
  | "emerald-split"
  | "navy-executive"
  | "obsidian-ember"
  | "azure-corporate"
  | "monochrome-blob"
  | "royal-biodata"
  | "gold-slate-biodata"
  | "teal-ribbon"
  | "plum-banner"
  | "crimson-dark"
  | "cobalt-wave"
  | "indigo-swiss"
  | "slate-timeline";

export type AccentColorId =
  | "original"
  | "white"
  | "navy"
  | "forest"
  | "teal"
  | "cobalt"
  | "plum"
  | "burgundy"
  | "crimson"
  | "ember"
  | "gold"
  | "charcoal";

export type StudioTab = "editor" | "tailor" | "review" | "cover-letter";

export type TextDirection = "ltr" | "rtl";

export type RolePresetId =
  | "simple"
  | "fresher"
  | "student"
  | "teacher"
  | "it"
  | "business"
  | "creative"
  | "biodata";

export interface SocialLinkItem {
  id: string;
  platform: string;
  url: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  title: string;
  contact: string;
}

export interface BiodataInfo {
  dob: string;
  gender: string;
  maritalStatus: string;
  religion: string;
  caste: string;
  height: string;
  complexion: string;
  bloodGroup: string;
  fatherName: string;
  fatherJob: string;
  motherName: string;
  motherJob: string;
  siblings: string;
  annualIncome: string;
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
  hobbies?: string[];
  references?: ReferenceItem[];
  biodata?: BiodataInfo;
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
