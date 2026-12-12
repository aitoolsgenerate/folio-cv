import type {
  AccentColorId,
  CVData,
  TemplateId,
  TextDirection,
} from "../types/cv";

export interface ExportedCVPayload {
  schemaVersion: string;
  exportedAt: string;
  template?: TemplateId;
  accent?: AccentColorId;
  direction?: TextDirection;
  personalInformation: {
    fullName: string;
    jobTitle: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    portfolio: string;
    photoUrl: string;
    showPhoto: boolean;
    summary: string;
  };
  experience: Array<{
    id: string;
    role: string;
    company: string;
    location: string;
    startDate: string;
    endDate: string;
    current: boolean;
    bullets: string[];
  }>;
  education: Array<{
    id: string;
    degree: string;
    institution: string;
    location: string;
    year: string;
    details: string;
  }>;
  skills: string[];
  languages: string[];
  certifications: Array<{
    id: string;
    name: string;
    issuer: string;
    year: string;
    credentialId: string;
  }>;
  projects: Array<{
    id: string;
    name: string;
    subtitle: string;
    year: string;
    link: string;
    description: string;
  }>;
  awards: Array<{
    id: string;
    title: string;
    issuer: string;
    year: string;
    description: string;
  }>;
  socialLinks: Array<{
    id: string;
    platform: string;
    url: string;
  }>;
}

export function buildCVExportPayload(
  cv: CVData,
  prefs?: { template: TemplateId; accent: AccentColorId; direction: TextDirection }
): ExportedCVPayload {
  return {
    schemaVersion: "1.0",
    exportedAt: new Date().toISOString(),
    template: prefs?.template,
    accent: prefs?.accent,
    direction: prefs?.direction,
    personalInformation: {
      fullName: cv.personal.fullName ?? "",
      jobTitle: cv.personal.jobTitle ?? "",
      email: cv.personal.email ?? "",
      phone: cv.personal.phone ?? "",
      location: cv.personal.location ?? "",
      linkedin: cv.personal.linkedin ?? "",
      portfolio: cv.personal.website ?? "",
      photoUrl: cv.personal.photoUrl ?? "",
      showPhoto: Boolean(cv.personal.showPhoto),
      summary: cv.summary ?? "",
    },
    experience: (cv.experience ?? []).map((exp) => ({
      id: exp.id,
      role: exp.role ?? "",
      company: exp.company ?? "",
      location: exp.location ?? "",
      startDate: exp.startDate ?? "",
      endDate: exp.current ? "Present" : (exp.endDate ?? ""),
      current: Boolean(exp.current),
      bullets: (exp.bullets ?? []).filter((b) => b.trim().length > 0),
    })),
    education: (cv.education ?? []).map((edu) => ({
      id: edu.id,
      degree: edu.degree ?? "",
      institution: edu.institution ?? "",
      location: edu.location ?? "",
      year: edu.year ?? "",
      details: edu.details ?? "",
    })),
    skills: (cv.skills ?? []).filter((s) => s.trim().length > 0),
    languages: (cv.languages ?? []).filter((l) => l.trim().length > 0),
    certifications: (cv.certifications ?? []).map((c) => ({
      id: c.id,
      name: c.name ?? "",
      issuer: c.issuer ?? "",
      year: c.year ?? "",
      credentialId: c.credentialId ?? "",
    })),
    projects: (cv.projects ?? []).map((p) => ({
      id: p.id,
      name: p.name ?? "",
      subtitle: p.subtitle ?? "",
      year: p.year ?? "",
      link: p.link ?? "",
      description: p.description ?? "",
    })),
    awards: (cv.awards ?? []).map((a) => ({
      id: a.id,
      title: a.title ?? "",
      issuer: a.issuer ?? "",
      year: a.year ?? "",
      description: a.description ?? "",
    })),
    socialLinks: (cv.socialLinks ?? []).map((s) => ({
      id: s.id,
      platform: s.platform ?? "",
      url: s.url ?? "",
    })),
  };
}

export function buildSafeFilename(
  fullName: string,
  ext: "json" | "pdf" | "docx"
): string {
  const slug = (fullName || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/gi, "-")
    .replace(/^-+|-+$/g, "");
  const datePart = new Date().toISOString().slice(0, 10);
  const base = slug || "resume";
  return `${base}-cv-${datePart}.${ext}`;
}

export function downloadCVAsJson(
  cv: CVData,
  prefs?: { template: TemplateId; accent: AccentColorId; direction: TextDirection }
): string {
  const payload = buildCVExportPayload(cv, prefs);
  const serialized = JSON.stringify(payload, null, 2);
  // Validate round-trip before download
  JSON.parse(serialized);

  const filename = buildSafeFilename(cv.personal.fullName, "json");
  const blob = new Blob([serialized], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

function asString(val: unknown): string {
  return typeof val === "string" ? val : "";
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((item): item is string => typeof item === "string");
}

const VALID_TEMPLATES: TemplateId[] = [
  "simple-classic",
  "emerald-split",
  "navy-executive",
  "obsidian-ember",
  "azure-corporate",
  "monochrome-blob",
  "teal-ribbon",
  "plum-banner",
  "crimson-dark",
  "cobalt-wave",
  "royal-biodata",
  "gold-slate-biodata",
  "indigo-swiss",
  "slate-timeline",
];

const VALID_ACCENTS: AccentColorId[] = [
  "original",
  "white",
  "navy",
  "forest",
  "teal",
  "cobalt",
  "plum",
  "burgundy",
  "crimson",
  "ember",
  "gold",
  "charcoal",
];

export function parseAndValidateImportedCV(rawText: string): {
  cv: CVData;
  template?: TemplateId;
  accent?: AccentColorId;
  direction?: TextDirection;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(
      "The selected file is not valid JSON. Please check for syntax errors and try again."
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(
      "Invalid CV JSON format: expected a JSON object at the top level."
    );
  }

  const obj = parsed as Record<string, unknown>;

  // Support both requested `personalInformation` schema and legacy `personal` schema
  const piRaw =
    obj.personalInformation && typeof obj.personalInformation === "object"
      ? (obj.personalInformation as Record<string, unknown>)
      : obj.personal && typeof obj.personal === "object"
        ? (obj.personal as Record<string, unknown>)
        : null;

  if (!piRaw) {
    throw new Error(
      "Invalid CV JSON: missing 'personalInformation' section. Export a CV JSON first or match the CV schema."
    );
  }

  const stamp = Date.now();

  const experienceRaw = Array.isArray(obj.experience) ? obj.experience : [];
  const educationRaw = Array.isArray(obj.education) ? obj.education : [];
  const certificationsRaw = Array.isArray(obj.certifications)
    ? obj.certifications
    : [];
  const projectsRaw = Array.isArray(obj.projects) ? obj.projects : [];
  const awardsRaw = Array.isArray(obj.awards) ? obj.awards : [];
  const socialLinksRaw = Array.isArray(obj.socialLinks) ? obj.socialLinks : [];

  const summary =
    asString(piRaw.summary) || asString(obj.summary);

  const cv: CVData = {
    personal: {
      fullName: asString(piRaw.fullName),
      jobTitle: asString(piRaw.jobTitle),
      email: asString(piRaw.email),
      phone: asString(piRaw.phone),
      location: asString(piRaw.location),
      linkedin: asString(piRaw.linkedin),
      website: asString(piRaw.portfolio) || asString(piRaw.website),
      photoUrl: asString(piRaw.photoUrl),
      showPhoto: Boolean(piRaw.showPhoto && asString(piRaw.photoUrl)),
    },
    summary,
    experience: experienceRaw
      .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === "object"))
      .map((e, i) => ({
        id: asString(e.id) || `exp-imp-${stamp}-${i}`,
        role: asString(e.role),
        company: asString(e.company),
        location: asString(e.location),
        startDate: asString(e.startDate),
        endDate: asString(e.endDate),
        current: Boolean(e.current),
        bullets: asStringArray(e.bullets).length
          ? asStringArray(e.bullets)
          : [""],
      })),
    education: educationRaw
      .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === "object"))
      .map((e, i) => ({
        id: asString(e.id) || `edu-imp-${stamp}-${i}`,
        degree: asString(e.degree),
        institution: asString(e.institution),
        location: asString(e.location),
        year: asString(e.year),
        details: asString(e.details),
      })),
    skills: asStringArray(obj.skills),
    languages: asStringArray(obj.languages),
    certifications: certificationsRaw
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
      .map((c, i) => ({
        id: asString(c.id) || `cert-imp-${stamp}-${i}`,
        name: asString(c.name),
        issuer: asString(c.issuer),
        year: asString(c.year),
        credentialId: asString(c.credentialId),
      })),
    projects: projectsRaw
      .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
      .map((p, i) => ({
        id: asString(p.id) || `proj-imp-${stamp}-${i}`,
        name: asString(p.name),
        subtitle: asString(p.subtitle),
        year: asString(p.year),
        link: asString(p.link),
        description: asString(p.description),
      })),
    awards: awardsRaw
      .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === "object"))
      .map((a, i) => ({
        id: asString(a.id) || `award-imp-${stamp}-${i}`,
        title: asString(a.title),
        issuer: asString(a.issuer),
        year: asString(a.year),
        description: asString(a.description),
      })),
    socialLinks: socialLinksRaw
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
      .map((s, i) => ({
        id: asString(s.id) || `soc-imp-${stamp}-${i}`,
        platform: asString(s.platform),
        url: asString(s.url),
      })),
  };

  const template = VALID_TEMPLATES.includes(obj.template as TemplateId)
    ? (obj.template as TemplateId)
    : undefined;
  const accent = VALID_ACCENTS.includes(obj.accent as AccentColorId)
    ? (obj.accent as AccentColorId)
    : undefined;
  const direction =
    obj.direction === "rtl" || obj.direction === "ltr"
      ? (obj.direction as TextDirection)
      : undefined;

  return { cv, template, accent, direction };
}
