import { useState } from "react";
import {
  Award,
  BookOpen,
  Briefcase,
  Camera,
  Code2,
  Gamepad2,
  Globe,
  GraduationCap,
  Heart,
  Home,
  Languages,
  Mail,
  MapPin,
  Music,
  Phone,
  Sparkles,
  Star,
  User,
  Users,
} from "lucide-react";
import type {
  AccentColorId,
  CVData,
  TemplateId,
  TextDirection,
} from "../types/cv";
import { ACCENT_COLORS } from "../data/sampleCV";

interface CVPreviewSheetProps {
  cv: CVData;
  template: TemplateId;
  accent: AccentColorId;
  direction?: TextDirection;
}

function CandidatePhoto({
  photoUrl,
  fullName,
  className,
  fallbackBg = "bg-slate-200 text-slate-700",
}: {
  photoUrl: string;
  fullName: string;
  className: string;
  fallbackBg?: string;
}) {
  const [failed, setFailed] = useState(false);

  const initials = (fullName || "CV")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  if (!photoUrl || failed) {
    return (
      <div
        className={`${className} flex items-center justify-center ${fallbackBg} font-bold tracking-wide select-none`}
        aria-label={fullName || "Candidate portrait"}
      >
        {initials || "CV"}
      </div>
    );
  }

  return (
    <img
      src={photoUrl}
      alt={fullName || "Candidate portrait"}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
    />
  );
}

function GoldOrnamentCorner({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6 74C6 42 20 14 74 6C48 16 32 30 22 52C18 61 15 69 6 74Z"
        stroke="#E6C27A"
        strokeWidth="2"
        fill="#E6C27A"
        fillOpacity="0.22"
      />
      <path
        d="M12 62C14 38 28 20 62 12"
        stroke="#E6C27A"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="26" cy="26" r="3" fill="#E6C27A" />
      <circle cx="44" cy="14" r="2" fill="#E6C27A" />
      <circle cx="14" cy="44" r="2" fill="#E6C27A" />
    </svg>
  );
}

function ColonPairRow({
  label,
  value,
  labelClass = "text-white/90",
  valueClass = "text-white",
}: {
  label: string;
  value?: string;
  labelClass?: string;
  valueClass?: string;
}) {
  if (!value || !value.trim()) return null;
  return (
    <div className="grid grid-cols-[118px_12px_1fr] items-baseline text-[11px] leading-[1.55]">
      <span className={`font-semibold ${labelClass}`}>{label}</span>
      <span className={labelClass}>:</span>
      <span className={valueClass}>{value}</span>
    </div>
  );
}

export function CVPreviewSheet({
  cv,
  template,
  accent,
  direction = "ltr",
}: CVPreviewSheetProps) {
  const palette = ACCENT_COLORS[accent];
  const isOriginal = accent === "original";

  const {
    personal,
    summary,
    experience,
    education,
    skills,
    languages,
    hobbies = [],
    references = [],
    biodata,
    certifications,
    projects,
    awards,
    socialLinks,
  } = cv;

  const extraSocialItems = (socialLinks ?? [])
    .filter((s) => s.url.trim())
    .map((s) => (s.platform.trim() ? `${s.platform}: ${s.url}` : s.url));

  const validExp = (experience ?? []).filter(
    (e) => e.role.trim() || e.company.trim()
  );
  const validEdu = (education ?? []).filter(
    (e) => e.institution.trim() || e.degree.trim()
  );
  const validCerts = (certifications ?? []).filter(
    (c) => c.name.trim() || c.issuer.trim()
  );
  const validProjects = (projects ?? []).filter(
    (p) => p.name.trim() || p.description.trim()
  );
  const validAwards = (awards ?? []).filter(
    (a) => a.title.trim() || a.issuer.trim()
  );
  const validRefs = (references ?? []).filter((r) => r.name.trim());
  const validHobbies = (hobbies ?? []).filter((h) => h.trim());

  const showPhotoSlot = Boolean(personal.showPhoto);

  // =========================================================================
  // 1. EMERALD SPLIT (Screenshot 57) — Cream Left + Forest Green Right Ribbons
  // =========================================================================
  if (template === "emerald-split") {
    const emerald = isOriginal ? "#164A15" : palette.hex;
    const cream = "#F2EFEA";

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-emerald urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 grid grid-cols-[80mm_1fr] overflow-hidden relative"
      >
        {/* Left Cream Column */}
        <aside
          className="relative p-7 pt-8 flex flex-col gap-5 text-slate-900 overflow-hidden"
          style={{ backgroundColor: cream }}
        >
          {/* Top-left dark diagonal corner backdrop */}
          <div
            className="absolute top-0 inset-x-0 h-32 pointer-events-none"
            style={{
              background:
                direction === "rtl"
                  ? "linear-gradient(195deg, #1A1A1A 52%, transparent 53%)"
                  : "linear-gradient(165deg, #1A1A1A 52%, transparent 53%)",
            }}
          />

          {showPhotoSlot && (
            <div className="relative z-10 mx-auto bg-white p-1.5 shadow-lg border border-slate-300 w-36 h-44">
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full"
              />
            </div>
          )}

          {summary.trim() && (
            <div className="relative z-10 space-y-2">
              <div className="flex items-center gap-2 text-slate-900">
                <User className="w-4 h-4 shrink-0" />
                <h2 className="text-[13px] font-bold tracking-tight">
                  Career Objective
                </h2>
              </div>
              <p className="text-[11px] leading-[1.6] text-slate-700">
                {summary}
              </p>
            </div>
          )}

          {skills.length > 0 && (
            <div className="relative z-10 space-y-2">
              <div className="flex items-center gap-2 text-slate-900">
                <Sparkles className="w-4 h-4 shrink-0" />
                <h2 className="text-[13px] font-bold tracking-tight">
                  Personal Skills
                </h2>
              </div>
              <ul className="space-y-1 text-[11px] text-slate-800 list-disc list-inside">
                {skills.map((skill, idx) => (
                  <li key={idx}>{skill}</li>
                ))}
              </ul>
            </div>
          )}

          {languages.length > 0 && (
            <div className="relative z-10 space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900">
                <Languages className="w-4 h-4 shrink-0" />
                <h2 className="text-[13px] font-bold tracking-tight">
                  Languages
                </h2>
              </div>
              <p className="text-[11px] text-slate-700">
                {languages.join(" · ")}
              </p>
            </div>
          )}

          <div className="relative z-10 space-y-2.5 mt-auto pt-2">
            <div className="flex items-center gap-2 text-slate-900">
              <Phone className="w-4 h-4 shrink-0" />
              <h2 className="text-[13px] font-bold uppercase tracking-wide">
                Contact
              </h2>
            </div>
            <div className="space-y-2 text-[11px] text-slate-800">
              {personal.phone && (
                <div>
                  <p className="font-semibold text-[10px] text-slate-600 flex items-center gap-1.5">
                    <Phone className="w-3 h-3" /> Phone
                  </p>
                  <p className="ps-4.5">{personal.phone}</p>
                </div>
              )}
              {personal.email && (
                <div>
                  <p className="font-semibold text-[10px] text-slate-600 flex items-center gap-1.5">
                    <Mail className="w-3 h-3" /> Email
                  </p>
                  <p className="ps-4.5 break-all">{personal.email}</p>
                </div>
              )}
              {personal.location && (
                <div>
                  <p className="font-semibold text-[10px] text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-3 h-3" /> Address
                  </p>
                  <p className="ps-4.5">{personal.location}</p>
                </div>
              )}
              {(personal.website || personal.linkedin || extraSocialItems.length > 0) && (
                <div>
                  <p className="font-semibold text-[10px] text-slate-600 flex items-center gap-1.5">
                    <Globe className="w-3 h-3" /> Links
                  </p>
                  <p className="ps-4.5 break-all">
                    {[personal.website, personal.linkedin, ...extraSocialItems]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Emerald Column */}
        <main
          className="relative p-7 pt-10 text-white flex flex-col gap-5"
          style={{ backgroundColor: emerald }}
        >
          {/* Decorative angled header corner */}
          <div
            className="absolute top-0 end-0 w-32 h-16 bg-black/25 pointer-events-none"
            style={{
              clipPath:
                direction === "rtl"
                  ? "polygon(0 0, 100% 0, 0 100%)"
                  : "polygon(0 0, 100% 0, 100% 100%)",
            }}
          />

          <header className="relative z-10 pb-2">
            <h1
              className="text-[30px] font-extrabold uppercase tracking-wide text-white leading-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className="text-[13px] font-medium text-emerald-100 mt-1">
              {personal.jobTitle || "Target Professional Title"}
            </p>
          </header>

          {validEdu.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-stretch">
                <div className="flex-1 bg-[#F2EFEA] text-slate-900 px-3.5 py-2 flex items-center gap-2 font-bold text-[13px]">
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Education</span>
                </div>
                <div className="w-4 bg-black/75" />
              </div>
              <div className="space-y-2.5 ps-1">
                {validEdu.map((edu) => (
                  <div key={edu.id} className="avoid-break">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-[11.5px] font-bold text-white">
                        {edu.degree}
                      </h3>
                      {edu.year && (
                        <span className="text-[10.5px] font-semibold text-white/90 shrink-0 tabular-nums">
                          {edu.year}
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-white/85">
                      {[edu.institution, edu.location, edu.details]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {validExp.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-stretch">
                <div className="flex-1 bg-[#F2EFEA] text-slate-900 px-3.5 py-2 flex items-center gap-2 font-bold text-[13px]">
                  <Briefcase className="w-4 h-4 shrink-0" />
                  <span>Experience</span>
                </div>
                <div className="w-4 bg-black/75" />
              </div>
              <div className="space-y-3 ps-1">
                {validExp.map((exp) => (
                  <div key={exp.id} className="avoid-break space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-[11.5px] font-bold text-white">
                        {exp.role}
                      </h3>
                      <span className="text-[10px] text-white/85 shrink-0 tabular-nums">
                        {[exp.startDate, exp.current ? "Present" : exp.endDate]
                          .filter(Boolean)
                          .join(" – ")}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-emerald-100/90 font-medium">
                      {[exp.company, exp.location].filter(Boolean).join(" · ")}
                    </p>
                    <ul className="space-y-0.5 text-[10.5px] text-white/90 list-disc list-inside">
                      {exp.bullets
                        .filter((b) => b.trim())
                        .map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(validCerts.length > 0 || validProjects.length > 0) && (
            <section className="space-y-3">
              <div className="flex items-stretch">
                <div className="flex-1 bg-[#F2EFEA] text-slate-900 px-3.5 py-2 flex items-center gap-2 font-bold text-[13px]">
                  <Code2 className="w-4 h-4 shrink-0" />
                  <span>Projects &amp; Technical Skills</span>
                </div>
                <div className="w-4 bg-black/75" />
              </div>
              <ul className="space-y-1.5 text-[11px] text-white/95 list-disc list-inside ps-1">
                {validProjects.map((p) => (
                  <li key={p.id}>
                    <span className="font-semibold">{p.name}</span>
                    {p.subtitle ? ` — ${p.subtitle}` : ""}
                  </li>
                ))}
                {validCerts.map((c) => (
                  <li key={c.id}>
                    <span className="font-semibold">{c.name}</span>
                    {c.issuer ? ` (${c.issuer})` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {validHobbies.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-stretch">
                <div className="flex-1 bg-[#F2EFEA] text-slate-900 px-3.5 py-2 flex items-center gap-2 font-bold text-[13px]">
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  <span>HOBBIES</span>
                </div>
                <div className="w-4 bg-black/75" />
              </div>
              <ul className="space-y-1 text-[11px] text-white/95 list-disc list-inside ps-2">
                {validHobbies.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            </section>
          )}
        </main>
      </div>
    );
  }

  // =========================================================================
  // 2. NAVY EXECUTIVE (Screenshot 59) — Navy Sidebar + Full-Width Navy Banners
  // =========================================================================
  if (template === "navy-executive") {
    const navy = isOriginal ? "#0B2256" : palette.hex;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-navy urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 grid grid-cols-[72mm_1fr] overflow-hidden"
      >
        {/* Left Navy Sidebar */}
        <aside
          className="p-6 pt-8 text-white flex flex-col items-center text-center gap-5"
          style={{ backgroundColor: navy }}
        >
          {showPhotoSlot && (
            <div className="w-36 h-36 rounded-full border-4 border-white overflow-hidden shadow-lg shrink-0">
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full"
                fallbackBg="bg-white/20 text-white"
              />
            </div>
          )}

          <div className="w-full space-y-2 text-[10.5px] text-white/95">
            {personal.phone && (
              <p className="flex items-center justify-center gap-1.5">
                <Phone className="w-3 h-3 shrink-0" />
                <span>{personal.phone}</span>
              </p>
            )}
            {personal.email && (
              <p className="flex items-center justify-center gap-1.5 break-all">
                <Mail className="w-3 h-3 shrink-0" />
                <span>{personal.email}</span>
              </p>
            )}
            {personal.location && (
              <p className="flex items-center justify-center gap-1.5">
                <MapPin className="w-3 h-3 shrink-0" />
                <span>{personal.location}</span>
              </p>
            )}
            {personal.website && (
              <p className="flex items-center justify-center gap-1.5 break-all">
                <Globe className="w-3 h-3 shrink-0" />
                <span>{personal.website}</span>
              </p>
            )}
            {personal.linkedin && (
              <p className="text-white/85 break-all">{personal.linkedin}</p>
            )}
          </div>

          {skills.length > 0 && (
            <div className="w-full pt-2 space-y-2">
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-white">
                Skills
              </h2>
              <ul className="space-y-1 text-[11px] text-white/90">
                {skills.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {languages.length > 0 && (
            <div className="w-full pt-2 space-y-2">
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-white">
                Languages
              </h2>
              <ul className="space-y-1 text-[11px] text-white/90">
                {languages.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          )}

          {validRefs.length > 0 && (
            <div className="w-full pt-2 space-y-2">
              <h2 className="text-[13px] font-bold uppercase tracking-wider text-white">
                Reference
              </h2>
              <div className="space-y-2 text-[10.5px] text-white/90">
                {validRefs.map((ref) => (
                  <div key={ref.id}>
                    <p className="font-bold uppercase text-white">{ref.name}</p>
                    {ref.title && <p className="text-white/80">{ref.title}</p>}
                    {ref.contact && (
                      <p className="text-white/80">{ref.contact}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Right Main Column */}
        <main className="py-8 flex flex-col gap-5 bg-white">
          {/* Full-width Navy Name Header Bar */}
          <div>
            <div
              className="px-6 py-4 text-white"
              style={{ backgroundColor: navy }}
            >
              <h1
                className="text-[30px] font-extrabold uppercase tracking-wide leading-none text-white"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {personal.fullName || "Your Full Name"}
              </h1>
            </div>
            <div
              className="px-6 py-1.5 mt-1.5 text-white text-[12px] font-semibold tracking-wide"
              style={{ backgroundColor: navy }}
            >
              {personal.jobTitle || "Your Designation"}
            </div>
            {summary.trim() && (
              <p className="px-6 pt-3.5 text-[11px] leading-[1.65] text-slate-700">
                {summary}
              </p>
            )}
          </div>

          {validExp.length > 0 && (
            <section className="space-y-3">
              <div
                className="px-6 py-2 text-white text-[13px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: navy }}
              >
                Work Experience
              </div>
              <div className="px-6 space-y-3.5">
                {validExp.map((exp) => (
                  <div key={exp.id} className="avoid-break space-y-1">
                    <h3 className="text-[11.5px] font-bold uppercase text-slate-900">
                      {exp.role}
                    </h3>
                    <p className="text-[10.5px] font-semibold text-slate-600">
                      {[
                        exp.company,
                        exp.location,
                        [exp.startDate, exp.current ? "Present" : exp.endDate]
                          .filter(Boolean)
                          .join(" – "),
                      ]
                        .filter(Boolean)
                        .join("  ||  ")}
                    </p>
                    <ul className="space-y-0.5 text-[11px] text-slate-700 list-disc list-inside">
                      {exp.bullets
                        .filter((b) => b.trim())
                        .map((b, idx) => (
                          <li key={idx}>{b}</li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {validEdu.length > 0 && (
            <section className="space-y-3">
              <div
                className="px-6 py-2 text-white text-[13px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: navy }}
              >
                Education
              </div>
              <div className="px-6 space-y-3">
                {validEdu.map((edu) => (
                  <div key={edu.id} className="avoid-break">
                    <h3 className="text-[11.5px] font-bold uppercase text-slate-900">
                      {edu.institution}
                    </h3>
                    <p className="text-[10.5px] font-semibold text-slate-700">
                      {[edu.degree, edu.year].filter(Boolean).join("  ||  ")}
                    </p>
                    {edu.details && (
                      <p className="text-[10.5px] text-slate-600 mt-0.5">
                        {edu.details}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {(validProjects.length > 0 || validCerts.length > 0 || validAwards.length > 0) && (
            <section className="space-y-2.5">
              <div
                className="px-6 py-2 text-white text-[13px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: navy }}
              >
                Projects &amp; Credentials
              </div>
              <div className="px-6 space-y-2 text-[11px] text-slate-700">
                {validProjects.map((p) => (
                  <div key={p.id}>
                    <span className="font-bold text-slate-900">{p.name}</span>
                    {p.year ? ` (${p.year})` : ""}
                    {p.description ? ` — ${p.description}` : ""}
                  </div>
                ))}
                {validCerts.map((c) => (
                  <div key={c.id}>
                    <span className="font-bold text-slate-900">{c.name}</span>
                    {c.issuer ? ` · ${c.issuer}` : ""}
                    {c.year ? ` (${c.year})` : ""}
                  </div>
                ))}
                {validAwards.map((a) => (
                  <div key={a.id}>
                    <span className="font-bold text-slate-900">{a.title}</span>
                    {a.issuer ? ` · ${a.issuer}` : ""}
                  </div>
                ))}
              </div>
            </section>
          )}

          {validHobbies.length > 0 && (
            <section className="px-6 pt-1">
              <p className="text-[10.5px] text-slate-600">
                <span className="font-bold uppercase text-slate-900">
                  Interests:{" "}
                </span>
                {validHobbies.join(" · ")}
              </p>
            </section>
          )}
        </main>
      </div>
    );
  }

  // =========================================================================
  // 3. OBSIDIAN EMBER (Screenshot 61) — Black Page & Burnt Orange Banners
  // =========================================================================
  if (template === "obsidian-ember") {
    const ember = isOriginal ? "#B93A0A" : palette.hex;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-obsidian urdu-friendly bg-[#0A0A0A] text-white w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.22)] border border-slate-800 flex flex-col overflow-hidden"
      >
        {/* Top Dark + Orange Header Banner with Framed Right Photo */}
        <header className="relative pt-7">
          <div className="px-8 pb-4 flex items-end justify-between gap-6">
            <div className="min-w-0">
              <h1
                className="text-[32px] font-extrabold uppercase tracking-wide text-white leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {personal.fullName || "Your Full Name"}
              </h1>
              <p className="text-[12px] font-bold uppercase tracking-widest text-white/90 mt-1.5">
                {personal.jobTitle || "Your Designation"}
              </p>
            </div>
            {showPhotoSlot && (
              <div className="relative z-20 w-32 h-36 bg-white p-1 shadow-xl shrink-0 -mb-16">
                <CandidatePhoto
                  photoUrl={personal.photoUrl}
                  fullName={personal.fullName}
                  className="w-full h-full"
                />
              </div>
            )}
          </div>

          <div
            className="px-8 py-4 text-white"
            style={{ backgroundColor: ember }}
          >
            <div className={showPhotoSlot ? "pe-36" : ""}>
              {summary.trim() && (
                <p className="text-[11px] leading-[1.55] text-white/95">
                  {summary}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10.5px] font-semibold text-white">
                {personal.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3 h-3" /> {personal.phone}
                  </span>
                )}
                {personal.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3 h-3" /> {personal.email}
                  </span>
                )}
                {personal.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3 h-3" /> {personal.location}
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Body Sections on Obsidian Black */}
        <div className="px-8 py-7 flex flex-col gap-6">
          {validExp.length > 0 && (
            <section className="space-y-3">
              <div className="border-b-2" style={{ borderColor: ember }}>
                <span
                  className="inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: ember }}
                >
                  Work Experience
                </span>
              </div>
              <div className="space-y-3.5">
                {validExp.map((exp) => (
                  <div
                    key={exp.id}
                    className="avoid-break grid grid-cols-[36mm_1fr] gap-4"
                  >
                    <div className="text-[10.5px] text-white/85">
                      <p className="font-bold uppercase text-white">
                        {exp.role}
                      </p>
                      <p className="text-white/75 tabular-nums">
                        {[exp.startDate, exp.current ? "Present" : exp.endDate]
                          .filter(Boolean)
                          .join(" – ")}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] font-bold uppercase text-white">
                        {[exp.company, exp.location]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <ul className="space-y-0.5 text-[10.5px] text-white/85 leading-[1.55] list-disc list-inside">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {validEdu.length > 0 && (
            <section className="space-y-3">
              <div className="border-b-2" style={{ borderColor: ember }}>
                <span
                  className="inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: ember }}
                >
                  Education
                </span>
              </div>
              <div className="space-y-3">
                {validEdu.map((edu) => (
                  <div
                    key={edu.id}
                    className="avoid-break grid grid-cols-[36mm_1fr] gap-4"
                  >
                    <div className="text-[10.5px] text-white/85">
                      <p className="font-bold uppercase text-white">
                        {edu.institution}
                      </p>
                      <p className="text-white/75 tabular-nums">{edu.year}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase text-white">
                        {edu.degree}
                      </p>
                      {edu.details && (
                        <p className="text-[10.5px] text-white/80 mt-0.5">
                          {edu.details}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {skills.length > 0 && (
            <section className="space-y-2.5">
              <div className="border-b-2" style={{ borderColor: ember }}>
                <span
                  className="inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: ember }}
                >
                  Core Capabilities &amp; Skills
                </span>
              </div>
              <p className="text-[11px] text-white/90 leading-relaxed">
                {skills.join("  ·  ")}
              </p>
            </section>
          )}

          {(validProjects.length > 0 || languages.length > 0) && (
            <section className="space-y-2.5">
              <div className="border-b-2" style={{ borderColor: ember }}>
                <span
                  className="inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: ember }}
                >
                  Projects &amp; Languages
                </span>
              </div>
              <div className="space-y-1.5 text-[11px] text-white/85">
                {validProjects.map((p) => (
                  <p key={p.id}>
                    <span className="font-bold text-white">{p.name}:</span>{" "}
                    {p.description}
                  </p>
                ))}
                {languages.length > 0 && (
                  <p>
                    <span className="font-bold text-white">Languages:</span>{" "}
                    {languages.join(" · ")}
                  </p>
                )}
              </div>
            </section>
          )}

          {validRefs.length > 0 && (
            <section className="space-y-2.5">
              <div className="border-b-2" style={{ borderColor: ember }}>
                <span
                  className="inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: ember }}
                >
                  Reference
                </span>
              </div>
              <div className="space-y-1 text-[11px] text-white/90">
                {validRefs.map((ref) => (
                  <p key={ref.id}>
                    <span className="font-bold uppercase text-white">
                      {ref.name}
                    </span>
                    {ref.title ? `, ${ref.title}` : ""}
                    {ref.contact ? ` · ${ref.contact}` : ""}
                  </p>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. AZURE CORPORATE (Screenshot 64) — Royal Navy Banner + Gold Stars + Blue Rail
  // =========================================================================
  if (template === "azure-corporate") {
    const deepNavy = isOriginal ? "#0B2B63" : palette.hex;
    const azure = isOriginal ? "#0070C0" : palette.hex;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-azure urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 flex flex-col overflow-hidden"
      >
        {/* Top Navy Header */}
        <header
          className="px-8 py-6 text-white relative"
          style={{ backgroundColor: deepNavy }}
        >
          <div className="flex items-center gap-7">
            {showPhotoSlot && <div className="w-36 shrink-0" />}
            <div className="flex-1 min-w-0">
              <h1
                className="text-[30px] font-bold tracking-tight text-white leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {personal.fullName || "Your Full Name"}
              </h1>
              <p className="text-[11.5px] font-semibold uppercase tracking-widest text-blue-100 mt-0.5">
                {personal.jobTitle || "Computer Software Developer"}
              </p>
              <div className="flex items-center gap-2 mt-2.5 text-amber-400">
                {Array.from({ length: 12 }).map((_, i) => (
                  <Star key={i} className="w-3 h-3 fill-amber-400" />
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Body Grid with Rounded Azure Sidebar */}
        <div className="flex-1 grid grid-cols-[68mm_1fr] px-5 pb-6 gap-6">
          {/* Left Azure Rail overlapping header */}
          <aside
            className="relative -mt-20 rounded-t-[44px] px-5 pt-6 pb-6 text-white flex flex-col gap-5 shadow-md"
            style={{ backgroundColor: azure }}
          >
            {showPhotoSlot && (
              <div className="mx-auto w-32 h-32 rounded-full border-4 border-white overflow-hidden shadow-lg bg-white shrink-0">
                <CandidatePhoto
                  photoUrl={personal.photoUrl}
                  fullName={personal.fullName}
                  className="w-full h-full"
                />
              </div>
            )}

            {summary.trim() && (
              <div className="space-y-1.5">
                <h2 className="text-[12px] font-bold uppercase tracking-wider border-b border-white/60 pb-1">
                  About Me
                </h2>
                <p className="text-[10.5px] leading-[1.55] text-white/95">
                  {summary}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <h2 className="text-[12px] font-bold uppercase tracking-wider border-b border-white/60 pb-1">
                Contact
              </h2>
              <div className="space-y-1.5 text-[10.5px] text-white/95">
                {personal.phone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3 shrink-0" /> {personal.phone}
                  </p>
                )}
                {personal.email && (
                  <p className="flex items-center gap-1.5 break-all">
                    <Mail className="w-3 h-3 shrink-0" /> {personal.email}
                  </p>
                )}
                {personal.location && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 shrink-0" /> {personal.location}
                  </p>
                )}
                {personal.website && (
                  <p className="flex items-center gap-1.5 break-all">
                    <Globe className="w-3 h-3 shrink-0" /> {personal.website}
                  </p>
                )}
              </div>
            </div>

            {skills.length > 0 && (
              <div className="space-y-1.5">
                <h2 className="text-[12px] font-bold uppercase tracking-wider border-b border-white/60 pb-1">
                  Key Skills
                </h2>
                <ul className="space-y-1 text-[10.5px] text-white/95">
                  {skills.map((skill, idx) => (
                    <li key={idx}>{skill}</li>
                  ))}
                </ul>
              </div>
            )}

            {validRefs.length > 0 && (
              <div className="space-y-1.5">
                <h2 className="text-[12px] font-bold uppercase tracking-wider border-b border-white/60 pb-1">
                  Reference
                </h2>
                <div className="space-y-1.5 text-[10.5px] text-white/95">
                  {validRefs.map((ref) => (
                    <div key={ref.id}>
                      <p className="font-bold uppercase">{ref.name}</p>
                      {ref.title && <p className="text-white/85">{ref.title}</p>}
                      {ref.contact && (
                        <p className="text-white/85">{ref.contact}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Right White Main Column */}
          <main className="pt-6 pe-3 flex flex-col gap-5">
            {validExp.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-900 border-b-2 border-slate-800 pb-1">
                  Work Experience
                </h2>
                <div className="space-y-3.5">
                  {validExp.map((exp) => (
                    <div key={exp.id} className="avoid-break space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold uppercase text-slate-900">
                          {exp.role}
                        </h3>
                        <span className="text-[10.5px] font-semibold text-slate-600 tabular-nums shrink-0">
                          {[
                            exp.startDate,
                            exp.current ? "Present" : exp.endDate,
                          ]
                            .filter(Boolean)
                            .join(" – ")}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-semibold uppercase text-slate-600">
                        {[exp.company, exp.location]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <ul className="space-y-0.5 text-[11px] text-slate-700 list-disc list-inside">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {validEdu.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-900 border-b-2 border-slate-800 pb-1">
                  Education
                </h2>
                <div className="space-y-2.5">
                  {validEdu.map((edu) => (
                    <div key={edu.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold uppercase text-slate-900">
                          {edu.institution}
                        </h3>
                        <span className="text-[10.5px] font-semibold text-slate-600 tabular-nums shrink-0">
                          {edu.year}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-semibold text-slate-700">
                        {edu.degree}
                      </p>
                      {edu.details && (
                        <p className="text-[10.5px] text-slate-600">
                          {edu.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {(validCerts.length > 0 || validProjects.length > 0 || languages.length > 0) && (
              <section className="space-y-2">
                <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-900 border-b-2 border-slate-800 pb-1">
                  Credentials &amp; Languages
                </h2>
                <div className="text-[11px] text-slate-700 space-y-1">
                  {validProjects.map((p) => (
                    <p key={p.id}>
                      <span className="font-bold text-slate-900">{p.name}:</span>{" "}
                      {p.description}
                    </p>
                  ))}
                  {validCerts.map((c) => (
                    <p key={c.id}>
                      <span className="font-bold text-slate-900">{c.name}</span>{" "}
                      ({c.issuer}
                      {c.year ? `, ${c.year}` : ""})
                    </p>
                  ))}
                  {languages.length > 0 && (
                    <p>
                      <span className="font-bold text-slate-900">
                        Languages:
                      </span>{" "}
                      {languages.join(" · ")}
                    </p>
                  )}
                </div>
              </section>
            )}

            {validHobbies.length > 0 && (
              <section className="space-y-2.5 mt-auto">
                <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-900 border-b-2 border-slate-800 pb-1">
                  Hobbies
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
                  {validHobbies.map((hobby, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-medium"
                    >
                      {i % 3 === 0 ? (
                        <BookOpen className="w-3 h-3 text-slate-600" />
                      ) : i % 3 === 1 ? (
                        <Camera className="w-3 h-3 text-slate-600" />
                      ) : (
                        <Music className="w-3 h-3 text-slate-600" />
                      )}
                      {hobby}
                    </span>
                  ))}
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. MONOCHROME ORGANIC BLOB (Screenshot 63) — Black Waves + Gray Card & Pills
  // =========================================================================
  if (template === "monochrome-blob") {
    const ink = isOriginal ? "#0F0F0F" : palette.hex;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-monochrome urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 relative overflow-hidden flex flex-col p-8 gap-6"
      >
        {/* Top-left & Top-right organic black shapes */}
        <svg
          viewBox="0 0 260 200"
          className="absolute top-0 start-0 w-56 h-44 pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0 0 H210 C180 65, 195 140, 120 155 C60 168, 25 190, 0 200 Z"
            fill={ink}
          />
        </svg>
        <svg
          viewBox="0 0 180 180"
          className="absolute top-0 end-0 w-32 h-32 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M180 0 V140 C120 120, 70 80, 40 0 Z" fill={ink} />
        </svg>
        <svg
          viewBox="0 0 200 160"
          className="absolute bottom-0 end-0 w-44 h-36 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M200 160 H10 C40 90, 120 65, 200 10 Z" fill={ink} />
        </svg>

        {/* Header: Circular Photo + Rounded Silver Card */}
        <header className="relative z-10 flex items-center gap-6 pt-2">
          {showPhotoSlot && (
            <div className="w-36 h-36 rounded-full border-4 border-white shadow-xl overflow-hidden bg-white shrink-0">
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full"
              />
            </div>
          )}

          <div className="flex-1 bg-[#E4E5E7] rounded-2xl p-5 shadow-sm border border-slate-300/60">
            <h1
              className="text-[26px] font-extrabold uppercase tracking-tight text-slate-950 leading-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className="text-[12px] font-semibold text-slate-700 mt-0.5">
              {personal.jobTitle || "Graphic Designer"}
            </p>
            <div className="mt-3 pt-2.5 border-t border-slate-300/80 space-y-1 text-[10.5px] text-slate-800">
              {personal.phone && (
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3 h-3 shrink-0" /> {personal.phone}
                </p>
              )}
              {personal.email && (
                <p className="flex items-center gap-1.5 break-all">
                  <Mail className="w-3 h-3 shrink-0" /> {personal.email}
                </p>
              )}
              {personal.location && (
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 shrink-0" /> {personal.location}
                </p>
              )}
            </div>
          </div>
        </header>

        {/* 2-Column Body with Rounded Pill Section Titles */}
        <div className="relative z-10 grid grid-cols-[62mm_1fr] gap-7 flex-1">
          <aside className="space-y-5">
            {skills.length > 0 && (
              <section className="space-y-2.5">
                <div className="inline-flex items-center gap-2 bg-[#D6D8DC] text-slate-950 px-3 py-1 rounded-lg font-bold text-[12px]">
                  <User className="w-3.5 h-3.5" />
                  <span>Personal Skills</span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-800 list-disc list-inside ps-1">
                  {skills.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </section>
            )}

            {validHobbies.length > 0 && (
              <section className="space-y-2.5">
                <div className="inline-flex items-center gap-2 bg-[#D6D8DC] text-slate-950 px-3 py-1 rounded-lg font-bold text-[12px]">
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>HOBBIES</span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-800 list-disc list-inside ps-1">
                  {validHobbies.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </section>
            )}

            {languages.length > 0 && (
              <section className="space-y-2.5">
                <div className="inline-flex items-center gap-2 bg-[#D6D8DC] text-slate-950 px-3 py-1 rounded-lg font-bold text-[12px]">
                  <Languages className="w-3.5 h-3.5" />
                  <span>Languages</span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-800 list-disc list-inside ps-1">
                  {languages.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </section>
            )}
          </aside>

          <main className="space-y-5">
            {summary.trim() && (
              <section className="space-y-2">
                <div className="inline-flex items-center gap-2 bg-[#D6D8DC] text-slate-950 px-3 py-1 rounded-lg font-bold text-[12px]">
                  <User className="w-3.5 h-3.5" />
                  <span>Career Objective</span>
                </div>
                <p className="text-[11px] leading-[1.6] text-slate-700">
                  {summary}
                </p>
              </section>
            )}

            {validEdu.length > 0 && (
              <section className="space-y-2.5">
                <div className="inline-flex items-center gap-2 bg-[#D6D8DC] text-slate-950 px-3 py-1 rounded-lg font-bold text-[12px]">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Education</span>
                </div>
                <div className="space-y-2.5">
                  {validEdu.map((edu) => (
                    <div key={edu.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold text-slate-900">
                          {edu.degree}
                        </h3>
                        <span className="text-[10.5px] font-semibold text-slate-600 tabular-nums shrink-0">
                          {edu.year}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-600">
                        {[edu.institution, edu.location, edu.details]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {validExp.length > 0 && (
              <section className="space-y-2.5">
                <div className="inline-flex items-center gap-2 bg-[#D6D8DC] text-slate-950 px-3 py-1 rounded-lg font-bold text-[12px]">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Experience</span>
                </div>
                <div className="space-y-3">
                  {validExp.map((exp) => (
                    <div key={exp.id} className="avoid-break space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold text-slate-900">
                          {exp.role} · {exp.company}
                        </h3>
                        <span className="text-[10.5px] text-slate-600 tabular-nums shrink-0">
                          {[
                            exp.startDate,
                            exp.current ? "Present" : exp.endDate,
                          ]
                            .filter(Boolean)
                            .join(" – ")}
                        </span>
                      </div>
                      <ul className="space-y-0.5 text-[10.5px] text-slate-700 list-disc list-inside">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {(validCerts.length > 0 || validProjects.length > 0) && (
              <section className="space-y-2">
                <div className="inline-flex items-center gap-2 bg-[#D6D8DC] text-slate-950 px-3 py-1 rounded-lg font-bold text-[12px]">
                  <Award className="w-3.5 h-3.5" />
                  <span>Technical Skills &amp; Certifications</span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-700 list-disc list-inside">
                  {validProjects.map((p) => (
                    <li key={p.id}>
                      <span className="font-semibold text-slate-900">
                        {p.name}
                      </span>{" "}
                      {p.subtitle ? `— ${p.subtitle}` : ""}
                    </li>
                  ))}
                  {validCerts.map((c) => (
                    <li key={c.id}>
                      <span className="font-semibold text-slate-900">
                        {c.name}
                      </span>{" "}
                      ({c.issuer})
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </main>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. ROYAL BIODATA (Screenshot 60) — Royal Maroon & Gold Ornamental Card
  // =========================================================================
  if (template === "royal-biodata") {
    const maroon = isOriginal ? "#5B0B13" : palette.hex;
    const gold = "#E8C37A";
    const highestDegree =
      validEdu.length > 0
        ? [validEdu[0].degree, validEdu[0].institution]
            .filter(Boolean)
            .join(", ")
        : "";

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-royal urdu-friendly text-white w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.22)] border border-amber-200/30 relative overflow-hidden p-9 flex flex-col gap-6"
        style={{ backgroundColor: maroon }}
      >
        {/* Ornamental Gold Corners */}
        <GoldOrnamentCorner className="w-16 h-16 absolute top-3 start-3 pointer-events-none" />
        <GoldOrnamentCorner className="w-16 h-16 absolute top-3 end-3 -scale-x-100 pointer-events-none" />
        <GoldOrnamentCorner className="w-16 h-16 absolute bottom-3 start-3 -scale-y-100 pointer-events-none" />
        <GoldOrnamentCorner className="w-16 h-16 absolute bottom-3 end-3 scale-[-1] pointer-events-none" />

        {/* Subtle Top Center Crest + Gold Name */}
        <header className="text-center pt-2 space-y-1">
          <div className="text-xs tracking-[0.35em] uppercase text-[#E8C37A]/85">
            ❧ Personal Biodata ❧
          </div>
          <h1
            className="text-[32px] font-bold tracking-wide"
            style={{ color: gold, fontFamily: "var(--font-serif-editorial)" }}
          >
            {personal.fullName || "Your Full Name"}
          </h1>
          {personal.jobTitle && (
            <p className="text-xs font-medium text-amber-100/85">
              {personal.jobTitle}
            </p>
          )}
        </header>

        {/* Top Photo + Personal Info Grid */}
        <div className="grid grid-cols-[44mm_1fr] gap-7 items-start pt-1">
          {showPhotoSlot ? (
            <div className="w-40 h-52 rounded-2xl border-[3px] border-[#E8C37A] p-1 bg-white/10 shadow-xl overflow-hidden shrink-0">
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full rounded-xl"
                fallbackBg="bg-white/15 text-[#E8C37A]"
              />
            </div>
          ) : (
            <div />
          )}

          <section className="space-y-2">
            <h2
              className="text-[14px] font-bold uppercase tracking-wider pb-1 border-b border-[#E8C37A]/40"
              style={{ color: gold }}
            >
              Personal Info
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Name" value={personal.fullName} />
              <ColonPairRow label="Date of Birth" value={biodata?.dob} />
              <ColonPairRow label="Gender" value={biodata?.gender} />
              <ColonPairRow
                label="Marital Status"
                value={biodata?.maritalStatus}
              />
              <ColonPairRow label="Religion" value={biodata?.religion} />
              <ColonPairRow label="Community / Caste" value={biodata?.caste} />
              <ColonPairRow label="Height" value={biodata?.height} />
              <ColonPairRow label="Complexion" value={biodata?.complexion} />
              <ColonPairRow label="Blood Group" value={biodata?.bloodGroup} />
              <ColonPairRow label="Profession" value={personal.jobTitle} />
              <ColonPairRow label="Highest Degree" value={highestDegree} />
              <ColonPairRow
                label="Annual Income"
                value={biodata?.annualIncome}
              />
            </div>
          </section>
        </div>

        {/* Lower Details */}
        <div className="ps-12 space-y-5">
          {(biodata?.fatherName ||
            biodata?.motherName ||
            biodata?.siblings) && (
            <section className="space-y-2">
              <h2
                className="text-[14px] font-bold tracking-wide"
                style={{ color: gold }}
              >
                Family Details
              </h2>
              <div className="space-y-1">
                <ColonPairRow
                  label="Father's Name"
                  value={biodata?.fatherName}
                />
                <ColonPairRow
                  label="Father's Job"
                  value={biodata?.fatherJob}
                />
                <ColonPairRow
                  label="Mother's Name"
                  value={biodata?.motherName}
                />
                <ColonPairRow
                  label="Mother's Job"
                  value={biodata?.motherJob}
                />
                <ColonPairRow label="Siblings" value={biodata?.siblings} />
              </div>
            </section>
          )}

          {validEdu.length > 0 && (
            <section className="space-y-1.5">
              <h2
                className="text-[14px] font-bold tracking-wide"
                style={{ color: gold }}
              >
                Education &amp; Career
              </h2>
              <div className="space-y-1 text-[11px] text-white/95">
                {validEdu.map((edu) => (
                  <p key={edu.id}>
                    <span className="font-semibold text-[#E8C37A]">
                      {edu.degree}
                    </span>
                    {edu.institution ? ` — ${edu.institution}` : ""}
                    {edu.year ? ` (${edu.year})` : ""}
                  </p>
                ))}
                {validExp.slice(0, 2).map((exp) => (
                  <p key={exp.id}>
                    <span className="font-semibold text-[#E8C37A]">
                      {exp.role}
                    </span>
                    {exp.company ? ` at ${exp.company}` : ""}
                  </p>
                ))}
              </div>
            </section>
          )}

          {(validHobbies.length > 0 || languages.length > 0) && (
            <section className="space-y-1.5">
              <h2
                className="text-[14px] font-bold tracking-wide"
                style={{ color: gold }}
              >
                Hobbies &amp; Interests
              </h2>
              <div className="space-y-1">
                <ColonPairRow
                  label="Hobbies"
                  value={validHobbies.join(", ")}
                />
                <ColonPairRow
                  label="Languages"
                  value={languages.join(", ")}
                />
              </div>
            </section>
          )}

          <section className="space-y-1.5">
            <h2
              className="text-[14px] font-bold uppercase tracking-wide"
              style={{ color: gold }}
            >
              Contact Details
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Phone" value={personal.phone} />
              <ColonPairRow label="Email" value={personal.email} />
              <ColonPairRow label="Address" value={personal.location} />
            </div>
          </section>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. GOLD & SLATE BIODATA (Screenshot 62) — Ochre Gold + Charcoal Split + Wave
  // =========================================================================
  const ochre = isOriginal ? "#B48936" : palette.hex;
  const charcoal = "#222222";

  return (
    <div
      dir={direction}
      className="cv-sheet-page cv-sheet-gold-slate urdu-friendly bg-white text-white w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.2)] border border-slate-200/80 flex flex-col overflow-hidden"
    >
      {/* Top Curved Wave Banner */}
      <header className="relative h-44 bg-[#4F473E] px-9 flex items-center justify-between overflow-hidden shrink-0">
        {/* Soft cream curved wave overlay */}
        <svg
          viewBox="0 0 800 180"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0 135 Q 240 165, 520 75 T 800 15 L 800 180 L 0 180 Z"
            fill="#FAF3EB"
          />
        </svg>

        <div className="relative z-10 max-w-[115mm]">
          <h1
            className="text-[32px] font-extrabold tracking-tight text-white drop-shadow-sm leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {personal.fullName || "Your Full Name"}
          </h1>
          {personal.jobTitle && (
            <p className="text-[12px] font-semibold text-amber-100 mt-1">
              {personal.jobTitle}
            </p>
          )}
        </div>

        {showPhotoSlot && (
          <div
            className="relative z-10 w-36 h-36 rounded-full border-[6px] overflow-hidden shadow-xl shrink-0 bg-white"
            style={{ borderColor: ochre }}
          >
            <CandidatePhoto
              photoUrl={personal.photoUrl}
              fullName={personal.fullName}
              className="w-full h-full"
            />
          </div>
        )}
      </header>

      {/* Two-Tone Full-Height Columns */}
      <div className="flex-1 grid grid-cols-2">
        {/* Left Ochre Gold Column */}
        <div
          className="p-7 space-y-5 text-white"
          style={{ backgroundColor: ochre }}
        >
          <section className="space-y-2.5">
            <h2 className="text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b border-white/40 pb-1">
              <Users className="w-4 h-4" />
              <span>Family Details</span>
            </h2>
            <div className="space-y-1">
              <ColonPairRow
                label="Father's Name"
                value={biodata?.fatherName}
              />
              <ColonPairRow label="Father's Job" value={biodata?.fatherJob} />
              <ColonPairRow
                label="Mother's Name"
                value={biodata?.motherName}
              />
              <ColonPairRow label="Mother's Job" value={biodata?.motherJob} />
              <ColonPairRow label="Siblings" value={biodata?.siblings} />
            </div>
          </section>

          {validEdu.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b border-white/40 pb-1">
                <GraduationCap className="w-4 h-4" />
                <span>Education</span>
              </h2>
              <div className="space-y-2">
                {validEdu.map((edu) => (
                  <div key={edu.id} className="text-[11px] leading-snug">
                    <p className="font-bold">{edu.degree}</p>
                    <p className="text-white/90">
                      {[edu.institution, edu.year].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(skills.length > 0 || validCerts.length > 0) && (
            <section className="space-y-2">
              <h2 className="text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b border-white/40 pb-1">
                <Award className="w-4 h-4" />
                <span>Skills &amp; Qualifications</span>
              </h2>
              <p className="text-[11px] text-white/95 leading-relaxed">
                {skills.join(" · ")}
              </p>
              {validCerts.map((c) => (
                <p key={c.id} className="text-[10.5px] text-white/90">
                  {c.name} {c.year ? `(${c.year})` : ""}
                </p>
              ))}
            </section>
          )}

          {validHobbies.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b border-white/40 pb-1">
                <Heart className="w-4 h-4" />
                <span>Hobbies &amp; Interests</span>
              </h2>
              <div className="space-y-1">
                <ColonPairRow
                  label="Hobbies"
                  value={validHobbies.join(", ")}
                />
                <ColonPairRow
                  label="Languages"
                  value={languages.join(", ")}
                />
              </div>
            </section>
          )}
        </div>

        {/* Right Charcoal Column */}
        <div
          className="p-7 space-y-5 text-white"
          style={{ backgroundColor: charcoal }}
        >
          <section className="space-y-2.5">
            <h2 className="text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b border-white/30 pb-1">
              <User className="w-4 h-4" />
              <span>Personal Info</span>
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Name" value={personal.fullName} />
              <ColonPairRow label="Date of Birth" value={biodata?.dob} />
              <ColonPairRow label="Gender" value={biodata?.gender} />
              <ColonPairRow
                label="Marital Status"
                value={biodata?.maritalStatus}
              />
              <ColonPairRow label="Religion" value={biodata?.religion} />
              <ColonPairRow label="Community" value={biodata?.caste} />
              <ColonPairRow label="Height" value={biodata?.height} />
              <ColonPairRow label="Complexion" value={biodata?.complexion} />
              <ColonPairRow label="Blood Group" value={biodata?.bloodGroup} />
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b border-white/30 pb-1">
              <Home className="w-4 h-4" />
              <span>Contact Details</span>
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Phone" value={personal.phone} />
              <ColonPairRow label="Email" value={personal.email} />
              <ColonPairRow label="Address" value={personal.location} />
              <ColonPairRow label="Website" value={personal.website} />
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b border-white/30 pb-1">
              <Briefcase className="w-4 h-4" />
              <span>Career &amp; Experience</span>
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Job Title" value={personal.jobTitle} />
              {validExp[0] && (
                <ColonPairRow label="Company" value={validExp[0].company} />
              )}
              <ColonPairRow
                label="Annual Income"
                value={biodata?.annualIncome}
              />
            </div>
            {validExp.length > 0 && (
              <div className="pt-1 space-y-2 text-[10.5px] text-white/85">
                {validExp.map((exp) => (
                  <div key={exp.id}>
                    <p className="font-bold text-white">
                      {exp.role} · {exp.company}
                    </p>
                    {exp.bullets[0] && <p>{exp.bullets[0]}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
