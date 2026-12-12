import type {
  CVAnalysisResult,
  CVData,
  JobTailorResult,
} from "../types/cv";

async function postJson<TResponse>(url: string, body: unknown): Promise<TResponse> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (res.status === 404) {
    throw new Error(
      "AI service endpoints are unavailable in static hosting mode. Manual CV editing, templates, PDF export, and JSON import/export continue to work."
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data as { error?: string }).error || `Request failed with status ${res.status}`
    );
  }
  return data as TResponse;
}

export async function generateFullCV(payload: {
  prompt: string;
  targetRole?: string;
  language?: string;
}): Promise<CVData> {
  const raw = await postJson<{
    personal: Partial<CVData["personal"]>;
    summary?: string;
    experience?: Array<Omit<CVData["experience"][number], "id">>;
    education?: Array<Omit<CVData["education"][number], "id">>;
    skills?: string[];
    languages?: string[];
    certifications?: Array<Omit<CVData["certifications"][number], "id">>;
    projects?: Array<Omit<CVData["projects"][number], "id">>;
    awards?: Array<Omit<CVData["awards"][number], "id">>;
    socialLinks?: Array<Omit<CVData["socialLinks"][number], "id">>;
  }>("/api/cv/generate-full", payload);

  const stamp = Date.now();
  return {
    personal: {
      fullName: raw.personal?.fullName ?? "",
      jobTitle: raw.personal?.jobTitle ?? "",
      email: raw.personal?.email ?? "",
      phone: raw.personal?.phone ?? "",
      location: raw.personal?.location ?? "",
      website: raw.personal?.website ?? "",
      linkedin: raw.personal?.linkedin ?? "",
      photoUrl: "",
      showPhoto: false,
    },
    summary: raw.summary ?? "",
    experience: (raw.experience ?? []).map((item, idx) => ({
      id: `exp-ai-${stamp}-${idx}`,
      company: item.company ?? "",
      role: item.role ?? "",
      location: item.location ?? "",
      startDate: item.startDate ?? "",
      endDate: item.endDate ?? "",
      current: Boolean(item.current),
      bullets: item.bullets?.length ? item.bullets : [""],
    })),
    education: (raw.education ?? []).map((item, idx) => ({
      id: `edu-ai-${stamp}-${idx}`,
      institution: item.institution ?? "",
      degree: item.degree ?? "",
      location: item.location ?? "",
      year: item.year ?? "",
      details: item.details ?? "",
    })),
    skills: raw.skills ?? [],
    languages: raw.languages ?? [],
    hobbies: [],
    references: [],
    biodata: {
      dob: "",
      gender: "",
      maritalStatus: "",
      religion: "",
      caste: "",
      height: "",
      complexion: "",
      bloodGroup: "",
      fatherName: "",
      fatherJob: "",
      motherName: "",
      motherJob: "",
      siblings: "",
      annualIncome: "",
    },
    certifications: (raw.certifications ?? []).map((item, idx) => ({
      id: `cert-ai-${stamp}-${idx}`,
      name: item.name ?? "",
      issuer: item.issuer ?? "",
      year: item.year ?? "",
      credentialId: item.credentialId ?? "",
    })),
    projects: (raw.projects ?? []).map((item, idx) => ({
      id: `proj-ai-${stamp}-${idx}`,
      name: item.name ?? "",
      subtitle: item.subtitle ?? "",
      year: item.year ?? "",
      link: item.link ?? "",
      description: item.description ?? "",
    })),
    awards: (raw.awards ?? []).map((item, idx) => ({
      id: `award-ai-${stamp}-${idx}`,
      title: item.title ?? "",
      issuer: item.issuer ?? "",
      year: item.year ?? "",
      description: item.description ?? "",
    })),
    socialLinks: (raw.socialLinks ?? []).map((item, idx) => ({
      id: `soc-ai-${stamp}-${idx}`,
      platform: item.platform ?? "",
      url: item.url ?? "",
    })),
  };
}

export async function polishSummary(payload: {
  currentSummary: string;
  jobTitle: string;
  experience: CVData["experience"];
  skills: string[];
  mode: "polish" | "draft";
}): Promise<string> {
  const data = await postJson<{ summary: string }>("/api/cv/polish-summary", payload);
  return data.summary;
}

export async function enhanceExperienceBullets(payload: {
  role: string;
  company: string;
  bullets: string[];
  targetRole?: string;
}): Promise<string[]> {
  const data = await postJson<{ bullets: string[] }>(
    "/api/cv/enhance-bullets",
    payload
  );
  return data.bullets;
}

export async function suggestSkills(payload: {
  jobTitle: string;
  existingSkills: string[];
  experience: CVData["experience"];
}): Promise<string[]> {
  const data = await postJson<{ skills: string[] }>("/api/cv/suggest-skills", payload);
  return data.skills;
}

export async function tailorCVToJob(payload: {
  cv: CVData;
  jobDescription: string;
  targetCompany?: string;
}): Promise<JobTailorResult> {
  return postJson<JobTailorResult>("/api/cv/tailor-job", payload);
}

export async function analyzeCV(cv: CVData): Promise<CVAnalysisResult> {
  return postJson<CVAnalysisResult>("/api/cv/analyze", { cv });
}

export async function generateCoverLetter(payload: {
  cv: CVData;
  targetRole: string;
  targetCompany: string;
  jobDescription: string;
  tone: string;
}): Promise<string> {
  const data = await postJson<{ letter: string }>("/api/cv/cover-letter", payload);
  return data.letter;
}
