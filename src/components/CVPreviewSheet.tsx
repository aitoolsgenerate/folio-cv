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

function GoldOrnamentCorner({
  className = "",
  color = "#E6C27A",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6 74C6 42 20 14 74 6C48 16 32 30 22 52C18 61 15 69 6 74Z"
        stroke={color}
        strokeWidth="2"
        fill={color}
        fillOpacity="0.22"
      />
      <path
        d="M12 62C14 38 28 20 62 12"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="26" cy="26" r="3" fill={color} />
      <circle cx="44" cy="14" r="2" fill={color} />
      <circle cx="14" cy="44" r="2" fill={color} />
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

function darkenHex(hex: string, factor = 0.65): string {
  const clean = hex.replace(/^#/, "");
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `#${r.toString(16).padStart(2, "0")}${g
    .toString(16)
    .padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export function CVPreviewSheet({
  cv,
  template,
  accent,
  direction = "ltr",
}: CVPreviewSheetProps) {
  const palette = ACCENT_COLORS[accent];
  const isOriginal = accent === "original";
  const isWhite = accent === "white";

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
  // 0. SIMPLE CLEAN — Crisp Classic White Single-Column CV (Optional Photo)
  // =========================================================================
  if (template === "simple-classic") {
    const ink = isWhite || isOriginal ? "#0F172A" : palette.hex;
    const contactLine = [
      personal.phone,
      personal.email,
      personal.location,
      personal.linkedin,
      personal.website,
      ...extraSocialItems,
    ].filter(Boolean);

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-simple urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.12)] border border-slate-200/80 px-[18mm] py-[16mm] flex flex-col gap-5"
      >
        {/* Clean Header */}
        <header
          className="flex items-start justify-between gap-6 pb-4 border-b-2"
          style={{ borderColor: ink }}
        >
          <div className="flex-1 min-w-0">
            <h1
              className="text-[28px] font-bold tracking-tight text-slate-950 leading-tight"
              style={{ fontFamily: "var(--font-display)", color: ink }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            {personal.jobTitle && (
              <p className="text-[13px] font-semibold text-slate-700 mt-1">
                {personal.jobTitle}
              </p>
            )}
            {contactLine.length > 0 && (
              <p className="text-[10.5px] text-slate-600 mt-2.5 leading-relaxed">
                {contactLine.join("   ·   ")}
              </p>
            )}
          </div>

          {showPhotoSlot && (
            <div className="w-24 h-28 rounded-lg border border-slate-300 p-0.5 bg-white shadow-sm overflow-hidden shrink-0">
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full rounded-[6px]"
              />
            </div>
          )}
        </header>

        {summary.trim() && (
          <section className="space-y-1.5">
            <h2
              className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b border-slate-300"
              style={{ color: ink }}
            >
              Professional Summary
            </h2>
            <p className="text-[11px] leading-[1.6] text-slate-700">
              {summary}
            </p>
          </section>
        )}

        {validExp.length > 0 && (
          <section className="space-y-2.5">
            <h2
              className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b border-slate-300"
              style={{ color: ink }}
            >
              Work Experience
            </h2>
            <div className="space-y-3">
              {validExp.map((exp) => (
                <div key={exp.id} className="avoid-break space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[11.5px] font-bold text-slate-900">
                      {exp.role}
                      {exp.company ? ` — ${exp.company}` : ""}
                    </h3>
                    <span className="text-[10.5px] font-medium text-slate-600 tabular-nums shrink-0">
                      {[exp.startDate, exp.current ? "Present" : exp.endDate]
                        .filter(Boolean)
                        .join(" – ")}
                    </span>
                  </div>
                  {exp.location && (
                    <p className="text-[10px] text-slate-500">{exp.location}</p>
                  )}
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
          <section className="space-y-2">
            <h2
              className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b border-slate-300"
              style={{ color: ink }}
            >
              Education
            </h2>
            <div className="space-y-2">
              {validEdu.map((edu) => (
                <div key={edu.id} className="avoid-break">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[11.5px] font-bold text-slate-900">
                      {edu.degree}
                    </h3>
                    <span className="text-[10.5px] font-medium text-slate-600 tabular-nums shrink-0">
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

        {(skills.length > 0 || languages.length > 0) && (
          <section className="space-y-1.5">
            <h2
              className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b border-slate-300"
              style={{ color: ink }}
            >
              Skills &amp; Languages
            </h2>
            {skills.length > 0 && (
              <p className="text-[11px] text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-900">Skills:</span>{" "}
                {skills.join(" · ")}
              </p>
            )}
            {languages.length > 0 && (
              <p className="text-[11px] text-slate-700">
                <span className="font-semibold text-slate-900">Languages:</span>{" "}
                {languages.join(" · ")}
              </p>
            )}
          </section>
        )}

        {(validProjects.length > 0 ||
          validCerts.length > 0 ||
          validAwards.length > 0) && (
          <section className="space-y-1.5">
            <h2
              className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b border-slate-300"
              style={{ color: ink }}
            >
              Projects, Certifications &amp; Awards
            </h2>
            <ul className="space-y-1 text-[11px] text-slate-700 list-disc list-inside">
              {validProjects.map((p) => (
                <li key={p.id}>
                  <span className="font-semibold text-slate-900">{p.name}</span>
                  {p.description ? ` — ${p.description}` : ""}
                </li>
              ))}
              {validCerts.map((c) => (
                <li key={c.id}>
                  <span className="font-semibold text-slate-900">{c.name}</span>
                  {c.issuer ? ` (${c.issuer})` : ""}
                  {c.year ? ` · ${c.year}` : ""}
                </li>
              ))}
              {validAwards.map((a) => (
                <li key={a.id}>
                  <span className="font-semibold text-slate-900">{a.title}</span>
                  {a.issuer ? ` — ${a.issuer}` : ""}
                  {a.year ? ` (${a.year})` : ""}
                </li>
              ))}
            </ul>
          </section>
        )}

        {(validHobbies.length > 0 || validRefs.length > 0) && (
          <section className="space-y-1.5">
            <h2
              className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b border-slate-300"
              style={{ color: ink }}
            >
              Additional Details
            </h2>
            {validHobbies.length > 0 && (
              <p className="text-[11px] text-slate-700">
                <span className="font-semibold text-slate-900">Hobbies:</span>{" "}
                {validHobbies.join(", ")}
              </p>
            )}
            {validRefs.map((ref) => (
              <p key={ref.id} className="text-[11px] text-slate-700">
                <span className="font-semibold text-slate-900">
                  Reference — {ref.name}
                </span>
                {ref.title ? `, ${ref.title}` : ""}
                {ref.contact ? ` (${ref.contact})` : ""}
              </p>
            ))}
          </section>
        )}
      </div>
    );
  }

  // =========================================================================
  // 1. EMERALD SPLIT (Screenshot 57) — Cream Left + Forest Green Right Ribbons
  // =========================================================================
  if (template === "emerald-split") {
    const emerald = isWhite ? "#FFFFFF" : isOriginal ? "#164A15" : palette.hex;
    const cream = isWhite ? "#F8FAFC" : "#F2EFEA";
    const rightTextMain = isWhite ? "text-slate-900" : "text-white";
    const rightTextSub = isWhite ? "text-slate-600" : "text-emerald-100";
    const rightTextBody = isWhite ? "text-slate-700" : "text-white/90";
    const ribbonBg = isWhite ? "#F1F5F9" : "#F2EFEA";
    const ribbonCap = isWhite ? "#0F172A" : "rgba(0,0,0,0.75)";

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-emerald urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 grid grid-cols-[80mm_1fr] overflow-hidden relative"
      >
        {/* Left Cream Column */}
        <aside
          className={`relative p-7 pt-8 flex flex-col gap-5 text-slate-900 overflow-hidden ${
            isWhite ? "border-e border-slate-200" : ""
          }`}
          style={{ backgroundColor: cream }}
        >
          {/* Top-left dark diagonal corner backdrop */}
          <div
            className="absolute top-0 inset-x-0 h-32 pointer-events-none"
            style={{
              background:
                direction === "rtl"
                  ? `linear-gradient(195deg, ${isWhite ? "#CBD5E1" : "#1A1A1A"} 52%, transparent 53%)`
                  : `linear-gradient(165deg, ${isWhite ? "#CBD5E1" : "#1A1A1A"} 52%, transparent 53%)`,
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

        {/* Right Emerald / White Column */}
        <main
          className={`relative p-7 pt-10 flex flex-col gap-5 ${rightTextMain}`}
          style={{ backgroundColor: emerald }}
        >
          <div
            className={`absolute top-0 end-0 w-32 h-16 pointer-events-none ${
              isWhite ? "bg-slate-200" : "bg-black/25"
            }`}
            style={{
              clipPath:
                direction === "rtl"
                  ? "polygon(0 0, 100% 0, 0 100%)"
                  : "polygon(0 0, 100% 0, 100% 100%)",
            }}
          />

          <header className="relative z-10 pb-2">
            <h1
              className={`text-[30px] font-extrabold uppercase tracking-wide leading-tight ${rightTextMain}`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className={`text-[13px] font-medium mt-1 ${rightTextSub}`}>
              {personal.jobTitle || "Target Professional Title"}
            </p>
          </header>

          {validEdu.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-stretch">
                <div
                  className="flex-1 text-slate-900 px-3.5 py-2 flex items-center gap-2 font-bold text-[13px]"
                  style={{ backgroundColor: ribbonBg }}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Education</span>
                </div>
                <div className="w-4" style={{ backgroundColor: ribbonCap }} />
              </div>
              <div className="space-y-2.5 ps-1">
                {validEdu.map((edu) => (
                  <div key={edu.id} className="avoid-break">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className={`text-[11.5px] font-bold ${rightTextMain}`}>
                        {edu.degree}
                      </h3>
                      {edu.year && (
                        <span className={`text-[10.5px] font-semibold shrink-0 tabular-nums ${rightTextBody}`}>
                          {edu.year}
                        </span>
                      )}
                    </div>
                    <p className={`text-[10.5px] ${rightTextBody}`}>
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
                <div
                  className="flex-1 text-slate-900 px-3.5 py-2 flex items-center gap-2 font-bold text-[13px]"
                  style={{ backgroundColor: ribbonBg }}
                >
                  <Briefcase className="w-4 h-4 shrink-0" />
                  <span>Experience</span>
                </div>
                <div className="w-4" style={{ backgroundColor: ribbonCap }} />
              </div>
              <div className="space-y-3 ps-1">
                {validExp.map((exp) => (
                  <div key={exp.id} className="avoid-break space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className={`text-[11.5px] font-bold ${rightTextMain}`}>
                        {exp.role}
                      </h3>
                      <span className={`text-[10px] shrink-0 tabular-nums ${rightTextBody}`}>
                        {[exp.startDate, exp.current ? "Present" : exp.endDate]
                          .filter(Boolean)
                          .join(" – ")}
                      </span>
                    </div>
                    <p className={`text-[10.5px] font-medium ${rightTextSub}`}>
                      {[exp.company, exp.location].filter(Boolean).join(" · ")}
                    </p>
                    <ul className={`space-y-0.5 text-[10.5px] list-disc list-inside ${rightTextBody}`}>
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

          {(validCerts.length > 0 || validProjects.length > 0 || validAwards.length > 0) && (
            <section className="space-y-3">
              <div className="flex items-stretch">
                <div
                  className="flex-1 text-slate-900 px-3.5 py-2 flex items-center gap-2 font-bold text-[13px]"
                  style={{ backgroundColor: ribbonBg }}
                >
                  <Code2 className="w-4 h-4 shrink-0" />
                  <span>Projects, Certifications &amp; Awards</span>
                </div>
                <div className="w-4" style={{ backgroundColor: ribbonCap }} />
              </div>
              <ul className={`space-y-1.5 text-[11px] list-disc list-inside ps-1 ${rightTextBody}`}>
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
                {validAwards.map((a) => (
                  <li key={a.id}>
                    <span className="font-semibold">{a.title}</span>
                    {a.issuer ? ` — ${a.issuer}` : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {validHobbies.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-stretch">
                <div
                  className="flex-1 text-slate-900 px-3.5 py-2 flex items-center gap-2 font-bold text-[13px]"
                  style={{ backgroundColor: ribbonBg }}
                >
                  <Gamepad2 className="w-4 h-4 shrink-0" />
                  <span>HOBBIES</span>
                </div>
                <div className="w-4" style={{ backgroundColor: ribbonCap }} />
              </div>
              <ul className={`space-y-1 text-[11px] list-disc list-inside ps-2 ${rightTextBody}`}>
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
    const navy = isWhite ? "#F8FAFC" : isOriginal ? "#0B2256" : palette.hex;
    const barBg = isWhite ? "#F1F5F9" : navy;
    const onNavyText = isWhite ? "text-slate-900" : "text-white";
    const onNavySub = isWhite ? "text-slate-700" : "text-white/90";
    const onNavyMuted = isWhite ? "text-slate-500" : "text-white/80";

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-navy urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 grid grid-cols-[72mm_1fr] overflow-hidden"
      >
        {/* Left Navy / Alabaster Sidebar */}
        <aside
          className={`p-6 pt-8 flex flex-col items-center text-center gap-5 ${onNavyText} ${
            isWhite ? "border-e border-slate-200" : ""
          }`}
          style={{ backgroundColor: navy }}
        >
          {showPhotoSlot && (
            <div
              className={`w-36 h-36 rounded-full border-4 overflow-hidden shadow-lg shrink-0 ${
                isWhite ? "border-slate-300" : "border-white"
              }`}
            >
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full"
                fallbackBg={
                  isWhite
                    ? "bg-slate-200 text-slate-800"
                    : "bg-white/20 text-white"
                }
              />
            </div>
          )}

          <div className={`w-full space-y-2 text-[10.5px] ${onNavySub}`}>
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
              <p className={`break-all ${onNavyMuted}`}>{personal.linkedin}</p>
            )}
          </div>

          {skills.length > 0 && (
            <div className="w-full pt-2 space-y-2">
              <h2 className={`text-[13px] font-bold uppercase tracking-wider ${onNavyText}`}>
                Skills
              </h2>
              <ul className={`space-y-1 text-[11px] ${onNavySub}`}>
                {skills.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {languages.length > 0 && (
            <div className="w-full pt-2 space-y-2">
              <h2 className={`text-[13px] font-bold uppercase tracking-wider ${onNavyText}`}>
                Languages
              </h2>
              <ul className={`space-y-1 text-[11px] ${onNavySub}`}>
                {languages.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          )}

          {validRefs.length > 0 && (
            <div className="w-full pt-2 space-y-2">
              <h2 className={`text-[13px] font-bold uppercase tracking-wider ${onNavyText}`}>
                Reference
              </h2>
              <div className={`space-y-2 text-[10.5px] ${onNavySub}`}>
                {validRefs.map((ref) => (
                  <div key={ref.id}>
                    <p className={`font-bold uppercase ${onNavyText}`}>{ref.name}</p>
                    {ref.title && <p className={onNavyMuted}>{ref.title}</p>}
                    {ref.contact && <p className={onNavyMuted}>{ref.contact}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Right Main Column */}
        <main className="py-8 flex flex-col gap-5 bg-white">
          {/* Full-width Name Header Bar */}
          <div>
            <div
              className={`px-6 py-4 ${onNavyText} ${
                isWhite ? "border-y border-slate-200" : ""
              }`}
              style={{ backgroundColor: barBg }}
            >
              <h1
                className={`text-[30px] font-extrabold uppercase tracking-wide leading-none ${onNavyText}`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {personal.fullName || "Your Full Name"}
              </h1>
            </div>
            <div
              className={`px-6 py-1.5 mt-1.5 text-[12px] font-semibold tracking-wide ${onNavyText} ${
                isWhite ? "border-b border-slate-200" : ""
              }`}
              style={{ backgroundColor: barBg }}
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
                className={`px-6 py-2 text-[13px] font-bold uppercase tracking-wider ${onNavyText} ${
                  isWhite ? "border-b border-slate-300" : ""
                }`}
                style={{ backgroundColor: barBg }}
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
                className={`px-6 py-2 text-[13px] font-bold uppercase tracking-wider ${onNavyText} ${
                  isWhite ? "border-b border-slate-300" : ""
                }`}
                style={{ backgroundColor: barBg }}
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
                className={`px-6 py-2 text-[13px] font-bold uppercase tracking-wider ${onNavyText} ${
                  isWhite ? "border-b border-slate-300" : ""
                }`}
                style={{ backgroundColor: barBg }}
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
    const ember = isWhite ? "#FFFFFF" : isOriginal ? "#B93A0A" : palette.hex;
    const onEmberText = isWhite ? "text-slate-950" : "text-white";
    const onEmberMuted = isWhite ? "text-slate-700" : "text-white/95";

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-obsidian urdu-friendly bg-[#0A0A0A] text-white w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.22)] border border-slate-800 flex flex-col overflow-hidden"
      >
        {/* Top Dark + Ember/White Header Banner with Framed Right Photo */}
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
              <div className="relative z-20 w-32 h-36 bg-white p-1 shadow-xl shrink-0 -mb-16 border border-slate-300">
                <CandidatePhoto
                  photoUrl={personal.photoUrl}
                  fullName={personal.fullName}
                  className="w-full h-full"
                />
              </div>
            )}
          </div>

          <div
            className={`px-8 py-4 ${onEmberText}`}
            style={{ backgroundColor: ember }}
          >
            <div className={showPhotoSlot ? "pe-36" : ""}>
              {summary.trim() && (
                <p className={`text-[11px] leading-[1.55] ${onEmberMuted}`}>
                  {summary}
                </p>
              )}
              <div className={`mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10.5px] font-semibold ${onEmberText}`}>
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
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onEmberText}`}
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
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onEmberText}`}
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
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onEmberText}`}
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

          {(validProjects.length > 0 || validCerts.length > 0 || languages.length > 0) && (
            <section className="space-y-2.5">
              <div className="border-b-2" style={{ borderColor: ember }}>
                <span
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onEmberText}`}
                  style={{ backgroundColor: ember }}
                >
                  Projects, Certifications &amp; Languages
                </span>
              </div>
              <div className="space-y-1.5 text-[11px] text-white/85">
                {validProjects.map((p) => (
                  <p key={p.id}>
                    <span className="font-bold text-white">{p.name}:</span>{" "}
                    {p.description}
                  </p>
                ))}
                {validCerts.map((c) => (
                  <p key={c.id}>
                    <span className="font-bold text-white">{c.name}</span>{" "}
                    {c.issuer ? `(${c.issuer})` : ""}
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
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onEmberText}`}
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
    const deepNavy = isWhite
      ? "#FFFFFF"
      : isOriginal
        ? "#0B2B63"
        : darkenHex(palette.hex, 0.62);
    const azure = isWhite
      ? "#F1F5F9"
      : isOriginal
        ? "#0070C0"
        : palette.hex;
    const headerTitleColor = isWhite ? "text-slate-950" : "text-white";
    const headerSubColor = isWhite ? "text-slate-600" : "text-blue-100";
    const railText = isWhite ? "text-slate-900" : "text-white";
    const railSubText = isWhite ? "text-slate-700" : "text-white/95";
    const railRule = isWhite ? "border-slate-300" : "border-white/60";

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-azure urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 flex flex-col overflow-hidden"
      >
        {/* Top Navy / Crisp White Header */}
        <header
          className={`px-8 py-6 relative ${headerTitleColor} ${
            isWhite ? "border-b border-slate-200" : ""
          }`}
          style={{ backgroundColor: deepNavy }}
        >
          <div className="flex items-center gap-7">
            {showPhotoSlot && <div className="w-36 shrink-0" />}
            <div className="flex-1 min-w-0">
              <h1
                className={`text-[30px] font-bold tracking-tight leading-tight ${headerTitleColor}`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {personal.fullName || "Your Full Name"}
              </h1>
              <p className={`text-[11.5px] font-semibold uppercase tracking-widest mt-0.5 ${headerSubColor}`}>
                {personal.jobTitle || "Computer Software Developer"}
              </p>
              <div className={`flex items-center gap-2 mt-2.5 ${isWhite ? "text-slate-700" : "text-amber-400"}`}>
                {Array.from({ length: 12 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3 h-3 ${isWhite ? "fill-slate-700" : "fill-amber-400"}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </header>

        {/* Body Grid with Rounded Azure / White-Slate Sidebar */}
        <div className="flex-1 grid grid-cols-[68mm_1fr] px-5 pb-6 gap-6">
          <aside
            className={`relative -mt-20 rounded-t-[44px] px-5 pt-6 pb-6 flex flex-col gap-5 shadow-md ${railText} ${
              isWhite ? "border border-slate-300" : ""
            }`}
            style={{ backgroundColor: azure }}
          >
            {showPhotoSlot && (
              <div
                className={`mx-auto w-32 h-32 rounded-full border-4 overflow-hidden shadow-lg bg-white shrink-0 ${
                  isWhite ? "border-slate-300" : "border-white"
                }`}
              >
                <CandidatePhoto
                  photoUrl={personal.photoUrl}
                  fullName={personal.fullName}
                  className="w-full h-full"
                />
              </div>
            )}

            {summary.trim() && (
              <div className="space-y-1.5">
                <h2 className={`text-[12px] font-bold uppercase tracking-wider border-b pb-1 ${railRule}`}>
                  About Me
                </h2>
                <p className={`text-[10.5px] leading-[1.55] ${railSubText}`}>
                  {summary}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <h2 className={`text-[12px] font-bold uppercase tracking-wider border-b pb-1 ${railRule}`}>
                Contact
              </h2>
              <div className={`space-y-1.5 text-[10.5px] ${railSubText}`}>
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
                <h2 className={`text-[12px] font-bold uppercase tracking-wider border-b pb-1 ${railRule}`}>
                  Key Skills
                </h2>
                <ul className={`space-y-1 text-[10.5px] ${railSubText}`}>
                  {skills.map((skill, idx) => (
                    <li key={idx}>{skill}</li>
                  ))}
                </ul>
              </div>
            )}

            {validRefs.length > 0 && (
              <div className="space-y-1.5">
                <h2 className={`text-[12px] font-bold uppercase tracking-wider border-b pb-1 ${railRule}`}>
                  Reference
                </h2>
                <div className={`space-y-1.5 text-[10.5px] ${railSubText}`}>
                  {validRefs.map((ref) => (
                    <div key={ref.id}>
                      <p className="font-bold uppercase">{ref.name}</p>
                      {ref.title && <p className={isWhite ? "text-slate-600" : "text-white/85"}>{ref.title}</p>}
                      {ref.contact && (
                        <p className={isWhite ? "text-slate-600" : "text-white/85"}>{ref.contact}</p>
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
    const ink = isWhite ? "#E2E8F0" : isOriginal ? "#0F0F0F" : palette.hex;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-monochrome urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 relative overflow-hidden flex flex-col p-8 gap-6"
      >
        {/* Top-left & Top-right organic shapes */}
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

        {/* Header: Circular Photo + Rounded Card */}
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

          <div
            className={`flex-1 rounded-2xl p-5 shadow-sm border ${
              isWhite
                ? "bg-white border-slate-300"
                : "bg-[#E4E5E7] border-slate-300/60"
            }`}
          >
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
  // 5B. TEAL DIAGONAL & RIBBONS — Warm Ivory Left + Deep Teal Right Ribbons
  // =========================================================================
  if (template === "teal-ribbon") {
    const teal = isWhite ? "#FFFFFF" : isOriginal ? "#0F4C5C" : palette.hex;
    const deepTeal = isWhite
      ? "#0F172A"
      : isOriginal
        ? "#09303A"
        : darkenHex(palette.hex, 0.65);
    const ivory = isWhite ? "#F8FAFC" : "#F8F6F2";
    const gold = isWhite ? "#334155" : "#E6C27A";
    const mainText = isWhite ? "text-slate-900" : "text-white";
    const mainSub = isWhite ? "text-slate-600" : "text-white/85";
    const mainBody = isWhite ? "text-slate-700" : "text-white/90";
    const ribbonBg = isWhite ? "#F1F5F9" : "#F8F6F2";
    const ribbonIconColor = isWhite ? "#0F172A" : teal;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-teal urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.16)] border border-slate-200/80 grid grid-cols-[76mm_1fr] overflow-hidden relative"
      >
        {/* Left Ivory Rail with Diagonal Top Accent */}
        <aside
          className={`relative p-7 pt-8 flex flex-col gap-5 text-slate-900 overflow-hidden ${
            isWhite ? "border-e border-slate-200" : ""
          }`}
          style={{ backgroundColor: ivory }}
        >
          <div
            className="absolute top-0 inset-x-0 h-28 pointer-events-none"
            style={{
              background:
                direction === "rtl"
                  ? `linear-gradient(195deg, ${isWhite ? "#CBD5E1" : deepTeal} 50%, transparent 51%)`
                  : `linear-gradient(165deg, ${isWhite ? "#CBD5E1" : deepTeal} 50%, transparent 51%)`,
            }}
          />

          {showPhotoSlot && (
            <div
              className="relative z-10 mx-auto w-36 h-36 rounded-full border-[4px] p-1 shadow-xl bg-white overflow-hidden shrink-0"
              style={{ borderColor: isWhite ? "#CBD5E1" : gold }}
            >
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full rounded-full"
              />
            </div>
          )}

          {summary.trim() && (
            <section className="relative z-10 space-y-1.5">
              <h2
                className="text-[12.5px] font-bold uppercase tracking-wider pb-1 border-b-2"
                style={{ color: deepTeal, borderColor: isWhite ? "#0F172A" : teal }}
              >
                Career Profile
              </h2>
              <p className="text-[10.8px] leading-[1.6] text-slate-700">
                {summary}
              </p>
            </section>
          )}

          {skills.length > 0 && (
            <section className="relative z-10 space-y-2">
              <h2
                className="text-[12.5px] font-bold uppercase tracking-wider pb-1 border-b-2"
                style={{ color: deepTeal, borderColor: isWhite ? "#0F172A" : teal }}
              >
                Core Skills
              </h2>
              <ul className="space-y-1 text-[10.8px] text-slate-800 list-disc list-inside">
                {skills.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </section>
          )}

          {languages.length > 0 && (
            <section className="relative z-10 space-y-1.5">
              <h2
                className="text-[12.5px] font-bold uppercase tracking-wider pb-1 border-b-2"
                style={{ color: deepTeal, borderColor: isWhite ? "#0F172A" : teal }}
              >
                Languages
              </h2>
              <p className="text-[10.8px] text-slate-700">
                {languages.join(" · ")}
              </p>
            </section>
          )}

          <section className="relative z-10 space-y-2 mt-auto pt-2">
            <h2
              className="text-[12.5px] font-bold uppercase tracking-wider pb-1 border-b-2"
              style={{ color: deepTeal, borderColor: isWhite ? "#0F172A" : teal }}
            >
              Contact
            </h2>
            <div className="space-y-1.5 text-[10.5px] text-slate-800">
              {personal.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: ribbonIconColor }} />
                  <span>{personal.phone}</span>
                </p>
              )}
              {personal.email && (
                <p className="flex items-center gap-2 break-all">
                  <Mail className="w-3.5 h-3.5 shrink-0" style={{ color: ribbonIconColor }} />
                  <span>{personal.email}</span>
                </p>
              )}
              {personal.location && (
                <p className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: ribbonIconColor }} />
                  <span>{personal.location}</span>
                </p>
              )}
              {personal.website && (
                <p className="flex items-center gap-2 break-all">
                  <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: ribbonIconColor }} />
                  <span>{personal.website}</span>
                </p>
              )}
            </div>
          </section>
        </aside>

        {/* Right Deep Teal / White Panel with Ivory Ribbon Banners */}
        <main
          className={`p-8 pt-9 flex flex-col gap-5 ${mainText}`}
          style={{ backgroundColor: teal }}
        >
          <header
            className={`pb-2 border-b ${
              isWhite ? "border-slate-300" : "border-white/25"
            }`}
          >
            <h1
              className={`text-[30px] font-extrabold uppercase tracking-wide leading-tight ${mainText}`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className="text-[13px] font-semibold mt-1" style={{ color: gold }}>
              {personal.jobTitle || "Target Professional Title"}
            </p>
          </header>

          {validExp.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-stretch">
                <div
                  className="flex-1 text-slate-900 px-3.5 py-1.5 flex items-center gap-2 font-bold text-[12.5px] uppercase tracking-wider"
                  style={{ backgroundColor: ribbonBg }}
                >
                  <Briefcase className="w-4 h-4 shrink-0" style={{ color: ribbonIconColor }} />
                  <span>Work Experience</span>
                </div>
                <div className="w-4" style={{ backgroundColor: gold }} />
              </div>
              <div className="space-y-3 ps-1">
                {validExp.map((exp) => (
                  <div key={exp.id} className="avoid-break space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className={`text-[11.5px] font-bold ${mainText}`}>
                        {exp.role}
                      </h3>
                      <span className={`text-[10px] shrink-0 tabular-nums ${mainSub}`}>
                        {[exp.startDate, exp.current ? "Present" : exp.endDate]
                          .filter(Boolean)
                          .join(" – ")}
                      </span>
                    </div>
                    <p className="text-[10.5px] font-medium" style={{ color: gold }}>
                      {[exp.company, exp.location].filter(Boolean).join(" · ")}
                    </p>
                    <ul className={`space-y-0.5 text-[10.5px] list-disc list-inside ${mainBody}`}>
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
              <div className="flex items-stretch">
                <div
                  className="flex-1 text-slate-900 px-3.5 py-1.5 flex items-center gap-2 font-bold text-[12.5px] uppercase tracking-wider"
                  style={{ backgroundColor: ribbonBg }}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" style={{ color: ribbonIconColor }} />
                  <span>Education</span>
                </div>
                <div className="w-4" style={{ backgroundColor: gold }} />
              </div>
              <div className="space-y-2 ps-1">
                {validEdu.map((edu) => (
                  <div key={edu.id} className="avoid-break">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className={`text-[11.5px] font-bold ${mainText}`}>
                        {edu.degree}
                      </h3>
                      <span className={`text-[10px] tabular-nums shrink-0 ${mainSub}`}>
                        {edu.year}
                      </span>
                    </div>
                    <p className={`text-[10.5px] ${mainSub}`}>
                      {[edu.institution, edu.location, edu.details]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(validProjects.length > 0 || validCerts.length > 0) && (
            <section className="space-y-2.5">
              <div className="flex items-stretch">
                <div
                  className="flex-1 text-slate-900 px-3.5 py-1.5 flex items-center gap-2 font-bold text-[12.5px] uppercase tracking-wider"
                  style={{ backgroundColor: ribbonBg }}
                >
                  <Code2 className="w-4 h-4 shrink-0" style={{ color: ribbonIconColor }} />
                  <span>Projects &amp; Certifications</span>
                </div>
                <div className="w-4" style={{ backgroundColor: gold }} />
              </div>
              <ul className={`space-y-1 text-[10.8px] list-disc list-inside ps-1 ${mainBody}`}>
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
            <section className="space-y-2 mt-auto">
              <div className="flex items-stretch">
                <div
                  className="flex-1 text-slate-900 px-3.5 py-1.5 flex items-center gap-2 font-bold text-[12.5px] uppercase tracking-wider"
                  style={{ backgroundColor: ribbonBg }}
                >
                  <Gamepad2 className="w-4 h-4 shrink-0" style={{ color: ribbonIconColor }} />
                  <span>Hobbies</span>
                </div>
                <div className="w-4" style={{ backgroundColor: gold }} />
              </div>
              <p className={`text-[11px] ps-1 ${mainBody}`}>
                {validHobbies.join("   ·   ")}
              </p>
            </section>
          )}
        </main>
      </div>
    );
  }

  // =========================================================================
  // 5C. PLUM & GOLD — Royal Plum Hero Header + Gold Divider + White 2-Col Body
  // =========================================================================
  if (template === "plum-banner") {
    const plum = isWhite ? "#FFFFFF" : isOriginal ? "#3B1742" : palette.hex;
    const gold = isWhite ? "#0F172A" : "#D4A359";
    const headingInk = isWhite ? "#0F172A" : plum;
    const heroText = isWhite ? "text-slate-950" : "text-white";
    const heroMeta = isWhite ? "text-slate-700" : "text-white/90";

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-plum urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.16)] border border-slate-200/80 flex flex-col overflow-hidden"
      >
        {/* Top Royal Plum / Crisp White Hero Banner */}
        <header
          className={`px-9 py-7 flex items-center justify-between gap-6 border-b-[6px] ${heroText}`}
          style={{ backgroundColor: plum, borderColor: gold }}
        >
          <div className="min-w-0 flex-1">
            <h1
              className={`text-[31px] font-extrabold uppercase tracking-wide leading-tight ${heroText}`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className="text-[13px] font-semibold mt-1" style={{ color: isWhite ? "#475569" : gold }}>
              {personal.jobTitle || "Target Professional Title"}
            </p>
            <div className={`mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10.5px] ${heroMeta}`}>
              {personal.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3 h-3" style={{ color: isWhite ? "#475569" : gold }} />
                  {personal.phone}
                </span>
              )}
              {personal.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3 h-3" style={{ color: isWhite ? "#475569" : gold }} />
                  {personal.email}
                </span>
              )}
              {personal.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" style={{ color: isWhite ? "#475569" : gold }} />
                  {personal.location}
                </span>
              )}
            </div>
          </div>

          {showPhotoSlot && (
            <div
              className="w-32 h-32 rounded-full border-[4px] overflow-hidden shadow-xl bg-white shrink-0"
              style={{ borderColor: isWhite ? "#CBD5E1" : gold }}
            >
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full"
              />
            </div>
          )}
        </header>

        {/* 2-Column Body */}
        <div className="flex-1 grid grid-cols-[66mm_1fr] gap-7 p-8">
          <aside className="space-y-5 bg-[#FAF7FB] rounded-xl p-5 border border-slate-200/70">
            {summary.trim() && (
              <section className="space-y-1.5">
                <h2
                  className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: headingInk, borderColor: gold }}
                >
                  About Me
                </h2>
                <p className="text-[10.8px] leading-[1.6] text-slate-700">
                  {summary}
                </p>
              </section>
            )}

            {skills.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: headingInk, borderColor: gold }}
                >
                  Key Skills
                </h2>
                <ul className="space-y-1 text-[10.8px] text-slate-800 list-disc list-inside">
                  {skills.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </section>
            )}

            {languages.length > 0 && (
              <section className="space-y-1.5">
                <h2
                  className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: headingInk, borderColor: gold }}
                >
                  Languages
                </h2>
                <p className="text-[10.8px] text-slate-700">
                  {languages.join(" · ")}
                </p>
              </section>
            )}

            {validHobbies.length > 0 && (
              <section className="space-y-1.5">
                <h2
                  className="text-[12px] font-bold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: headingInk, borderColor: gold }}
                >
                  Hobbies
                </h2>
                <p className="text-[10.8px] text-slate-700">
                  {validHobbies.join(" · ")}
                </p>
              </section>
            )}
          </aside>

          <main className="space-y-5">
            {validExp.length > 0 && (
              <section className="space-y-3">
                <h2
                  className="text-[13px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: headingInk, borderColor: headingInk }}
                >
                  Work Experience
                </h2>
                <div className="space-y-3.5">
                  {validExp.map((exp) => (
                    <div key={exp.id} className="avoid-break space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold text-slate-900">
                          {exp.role}
                        </h3>
                        <span className="text-[10px] font-semibold text-slate-600 tabular-nums shrink-0">
                          {[exp.startDate, exp.current ? "Present" : exp.endDate]
                            .filter(Boolean)
                            .join(" – ")}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-semibold" style={{ color: headingInk }}>
                        {[exp.company, exp.location].filter(Boolean).join(" · ")}
                      </p>
                      <ul className="space-y-0.5 text-[10.8px] text-slate-700 list-disc list-inside">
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
              <section className="space-y-2.5">
                <h2
                  className="text-[13px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: headingInk, borderColor: headingInk }}
                >
                  Education
                </h2>
                <div className="space-y-2.5">
                  {validEdu.map((edu) => (
                    <div key={edu.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold text-slate-900">
                          {edu.degree}
                        </h3>
                        <span className="text-[10px] font-semibold text-slate-600 tabular-nums shrink-0">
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

            {(validProjects.length > 0 || validCerts.length > 0) && (
              <section className="space-y-2">
                <h2
                  className="text-[13px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: headingInk, borderColor: headingInk }}
                >
                  Projects &amp; Credentials
                </h2>
                <ul className="space-y-1 text-[10.8px] text-slate-700 list-disc list-inside">
                  {validProjects.map((p) => (
                    <li key={p.id}>
                      <span className="font-bold text-slate-900">{p.name}:</span>{" "}
                      {p.description}
                    </li>
                  ))}
                  {validCerts.map((c) => (
                    <li key={c.id}>
                      <span className="font-bold text-slate-900">{c.name}</span>{" "}
                      ({c.issuer})
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {validRefs.length > 0 && (
              <section className="space-y-1.5">
                <h2
                  className="text-[13px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: headingInk, borderColor: headingInk }}
                >
                  Reference
                </h2>
                {validRefs.map((ref) => (
                  <p key={ref.id} className="text-[10.8px] text-slate-700">
                    <span className="font-bold text-slate-900">{ref.name}</span>
                    {ref.title ? ` — ${ref.title}` : ""}
                    {ref.contact ? ` · ${ref.contact}` : ""}
                  </p>
                ))}
              </section>
            )}
          </main>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5D. CRIMSON DARK — Charcoal Page + Crimson / Crisp White Ribbon Tabs
  // =========================================================================
  if (template === "crimson-dark") {
    const crimson = isWhite ? "#FFFFFF" : isOriginal ? "#991B1B" : palette.hex;
    const onTabText = isWhite ? "text-slate-950" : "text-white";
    const onTabMuted = isWhite ? "text-slate-700" : "text-white/95";

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-crimson urdu-friendly bg-[#121318] text-white w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.24)] border border-slate-800 flex flex-col overflow-hidden"
      >
        <header className="relative pt-7">
          <div className="px-8 pb-4 flex items-end justify-between gap-6">
            <div className="min-w-0">
              <h1
                className="text-[31px] font-extrabold uppercase tracking-wide text-white leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {personal.fullName || "Your Full Name"}
              </h1>
              <p className="text-[12px] font-bold uppercase tracking-widest text-rose-200 mt-1.5">
                {personal.jobTitle || "Your Designation"}
              </p>
            </div>
            {showPhotoSlot && (
              <div className="relative z-20 w-32 h-36 bg-white p-1 shadow-xl shrink-0 -mb-16 rounded-md border border-slate-300">
                <CandidatePhoto
                  photoUrl={personal.photoUrl}
                  fullName={personal.fullName}
                  className="w-full h-full rounded-[3px]"
                />
              </div>
            )}
          </div>

          <div
            className={`px-8 py-4 ${onTabText}`}
            style={{ backgroundColor: crimson }}
          >
            <div className={showPhotoSlot ? "pe-36" : ""}>
              {summary.trim() && (
                <p className={`text-[11px] leading-[1.55] ${onTabMuted}`}>
                  {summary}
                </p>
              )}
              <div className={`mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[10.5px] font-semibold ${onTabText}`}>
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

        <div className="px-8 py-7 flex flex-col gap-5">
          {validExp.length > 0 && (
            <section className="space-y-3">
              <div className="border-b-2" style={{ borderColor: crimson }}>
                <span
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onTabText}`}
                  style={{ backgroundColor: crimson }}
                >
                  Work Experience
                </span>
              </div>
              <div className="space-y-3">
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
                        {[exp.company, exp.location].filter(Boolean).join(" · ")}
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
              <div className="border-b-2" style={{ borderColor: crimson }}>
                <span
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onTabText}`}
                  style={{ backgroundColor: crimson }}
                >
                  Education
                </span>
              </div>
              <div className="space-y-2.5">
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
                        <p className="text-[10.5px] text-white/80">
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
              <div className="border-b-2" style={{ borderColor: crimson }}>
                <span
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onTabText}`}
                  style={{ backgroundColor: crimson }}
                >
                  Key Skills
                </span>
              </div>
              <p className="text-[11px] text-white/90 leading-relaxed">
                {skills.join("  ·  ")}
              </p>
            </section>
          )}

          {(validProjects.length > 0 || validCerts.length > 0 || languages.length > 0) && (
            <section className="space-y-2">
              <div className="border-b-2" style={{ borderColor: crimson }}>
                <span
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onTabText}`}
                  style={{ backgroundColor: crimson }}
                >
                  Projects, Certifications &amp; Languages
                </span>
              </div>
              <div className="space-y-1 text-[11px] text-white/85">
                {validProjects.map((p) => (
                  <p key={p.id}>
                    <span className="font-bold text-white">{p.name}:</span>{" "}
                    {p.description}
                  </p>
                ))}
                {validCerts.map((c) => (
                  <p key={c.id}>
                    <span className="font-bold text-white">{c.name}</span>{" "}
                    {c.issuer ? `(${c.issuer})` : ""}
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
            <section className="space-y-2">
              <div className="border-b-2" style={{ borderColor: crimson }}>
                <span
                  className={`inline-block px-4 py-1 text-[12px] font-bold uppercase tracking-wider ${onTabText}`}
                  style={{ backgroundColor: crimson }}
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
  // 5E. COBALT WAVE — White Canvas + Cobalt / Silver Corner Waves & Pills
  // =========================================================================
  if (template === "cobalt-wave") {
    const cobalt = isWhite ? "#E2E8F0" : isOriginal ? "#1D4ED8" : palette.hex;
    const pillBg = isWhite ? "#FFFFFF" : isOriginal ? "#DBEAFE" : palette.softBg;
    const pillHeaderBg = isWhite ? "#F1F5F9" : cobalt;
    const pillHeaderText = isWhite ? "text-slate-900" : "text-white";
    const cardInk = isWhite ? "#0F172A" : cobalt;
    const cardBorder = isWhite ? "#CBD5E1" : cobalt;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-cobalt urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 relative overflow-hidden flex flex-col p-8 gap-6"
      >
        <svg
          viewBox="0 0 260 200"
          className="absolute top-0 start-0 w-56 h-44 pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0 0 H210 C180 65, 195 140, 120 155 C60 168, 25 190, 0 200 Z"
            fill={cobalt}
          />
        </svg>
        <svg
          viewBox="0 0 180 180"
          className="absolute top-0 end-0 w-32 h-32 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M180 0 V140 C120 120, 70 80, 40 0 Z" fill={cobalt} />
        </svg>
        <svg
          viewBox="0 0 200 160"
          className="absolute bottom-0 end-0 w-44 h-36 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M200 160 H10 C40 90, 120 65, 200 10 Z" fill={cobalt} />
        </svg>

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

          <div
            className="flex-1 rounded-2xl p-5 shadow-sm border"
            style={{ backgroundColor: pillBg, borderColor: cardBorder }}
          >
            <h1
              className="text-[26px] font-extrabold uppercase tracking-tight leading-tight"
              style={{ fontFamily: "var(--font-display)", color: cardInk }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className="text-[12px] font-semibold text-slate-800 mt-0.5">
              {personal.jobTitle || "Target Professional Title"}
            </p>
            <div className="mt-3 pt-2.5 border-t border-slate-300/70 space-y-1 text-[10.5px] text-slate-800">
              {personal.phone && (
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3 h-3 shrink-0" style={{ color: cardInk }} />
                  {personal.phone}
                </p>
              )}
              {personal.email && (
                <p className="flex items-center gap-1.5 break-all">
                  <Mail className="w-3 h-3 shrink-0" style={{ color: cardInk }} />
                  {personal.email}
                </p>
              )}
              {personal.location && (
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 shrink-0" style={{ color: cardInk }} />
                  {personal.location}
                </p>
              )}
            </div>
          </div>
        </header>

        <div className="relative z-10 grid grid-cols-[62mm_1fr] gap-7 flex-1">
          <aside className="space-y-5">
            {skills.length > 0 && (
              <section className="space-y-2.5">
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg font-bold text-[12px] ${pillHeaderText}`}
                  style={{ backgroundColor: pillHeaderBg }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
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
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg font-bold text-[12px] ${pillHeaderText}`}
                  style={{ backgroundColor: pillHeaderBg }}
                >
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
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg font-bold text-[12px] ${pillHeaderText}`}
                  style={{ backgroundColor: pillHeaderBg }}
                >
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
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg font-bold text-[12px] ${pillHeaderText}`}
                  style={{ backgroundColor: pillHeaderBg }}
                >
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
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg font-bold text-[12px] ${pillHeaderText}`}
                  style={{ backgroundColor: pillHeaderBg }}
                >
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
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg font-bold text-[12px] ${pillHeaderText}`}
                  style={{ backgroundColor: pillHeaderBg }}
                >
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
                          {[exp.startDate, exp.current ? "Present" : exp.endDate]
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

            {(validProjects.length > 0 || validCerts.length > 0) && (
              <section className="space-y-2">
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg font-bold text-[12px] ${pillHeaderText}`}
                  style={{ backgroundColor: pillHeaderBg }}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Projects &amp; Certifications</span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-700 list-disc list-inside">
                  {validProjects.map((p) => (
                    <li key={p.id}>
                      <span className="font-semibold text-slate-900">{p.name}</span>
                      {p.subtitle ? ` — ${p.subtitle}` : ""}
                    </li>
                  ))}
                  {validCerts.map((c) => (
                    <li key={c.id}>
                      <span className="font-semibold text-slate-900">{c.name}</span>
                      {c.issuer ? ` (${c.issuer})` : ""}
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
  // 5F. SWISS EDITORIAL — Architectural Top Rule + Vertical Timeline + Crisp Left Rail
  // =========================================================================
  if (template === "indigo-swiss") {
    const brand = isWhite ? "#0F172A" : isOriginal ? "#312E81" : palette.hex;
    const softBand = isWhite ? "#F8FAFC" : isOriginal ? "#EEF2FF" : palette.softBg;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-indigo urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.14)] border border-slate-200/80 flex flex-col overflow-hidden"
      >
        <div className="h-2.5 w-full shrink-0" style={{ backgroundColor: brand }} />

        {/* Architectural Header */}
        <header className="px-9 pt-7 pb-5 flex items-center justify-between gap-7">
          <div className="min-w-0 flex-1 space-y-2">
            <h1
              className="text-[33px] font-extrabold tracking-tight leading-none"
              style={{ fontFamily: "var(--font-display)", color: brand }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-slate-600">
              {personal.jobTitle || "Target Professional Title"}
            </p>
            {summary.trim() && (
              <p className="text-[11px] leading-[1.6] text-slate-700 pt-1">
                {summary}
              </p>
            )}
          </div>

          {showPhotoSlot && (
            <div
              className="w-32 h-36 rounded-xl border-2 p-1 bg-white shadow-md overflow-hidden shrink-0"
              style={{ borderColor: isWhite ? "#CBD5E1" : brand }}
            >
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full rounded-lg"
              />
            </div>
          )}
        </header>

        {/* Contact Strip */}
        <div
          className="px-9 py-2.5 border-y border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-1 text-[10.5px] font-medium text-slate-800"
          style={{ backgroundColor: softBand }}
        >
          {personal.phone && (
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3 h-3" style={{ color: brand }} />
              {personal.phone}
            </span>
          )}
          {personal.email && (
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3 h-3" style={{ color: brand }} />
              {personal.email}
            </span>
          )}
          {personal.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3 h-3" style={{ color: brand }} />
              {personal.location}
            </span>
          )}
          {personal.website && (
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-3 h-3" style={{ color: brand }} />
              {personal.website}
            </span>
          )}
        </div>

        {/* Asymmetric 2-Column Body */}
        <div className="flex-1 grid grid-cols-[62mm_1fr] gap-8 px-9 py-7">
          <aside className="space-y-6">
            {skills.length > 0 && (
              <section className="space-y-2.5">
                <h2
                  className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] pb-1.5 border-b-2"
                  style={{ color: brand, borderColor: brand }}
                >
                  Core Skills
                </h2>
                <div className="space-y-2">
                  {skills.map((skill, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-800">
                        <span>{skill}</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(68, 96 - (idx % 4) * 7)}%`,
                            backgroundColor: isWhite ? "#334155" : brand,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {languages.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] pb-1.5 border-b-2"
                  style={{ color: brand, borderColor: brand }}
                >
                  Languages
                </h2>
                <ul className="space-y-1 text-[10.8px] text-slate-700 list-disc list-inside">
                  {languages.map((lang, i) => (
                    <li key={i}>{lang}</li>
                  ))}
                </ul>
              </section>
            )}

            {validCerts.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] pb-1.5 border-b-2"
                  style={{ color: brand, borderColor: brand }}
                >
                  Certifications
                </h2>
                <div className="space-y-1.5 text-[10.5px] text-slate-700">
                  {validCerts.map((c) => (
                    <div key={c.id}>
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-slate-600">
                        {[c.issuer, c.year].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {validHobbies.length > 0 && (
              <section className="space-y-1.5">
                <h2
                  className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] pb-1.5 border-b-2"
                  style={{ color: brand, borderColor: brand }}
                >
                  Interests
                </h2>
                <p className="text-[10.8px] text-slate-700">
                  {validHobbies.join(" · ")}
                </p>
              </section>
            )}
          </aside>

          <main className="space-y-6">
            {validExp.length > 0 && (
              <section className="space-y-3.5">
                <h2
                  className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] pb-1.5 border-b-2"
                  style={{ color: brand, borderColor: brand }}
                >
                  Work Experience
                </h2>
                <div className="space-y-4">
                  {validExp.map((exp) => (
                    <div
                      key={exp.id}
                      className="avoid-break relative ps-4 border-s-2 border-slate-200 space-y-1"
                    >
                      <span
                        className="absolute -start-[5px] top-1.5 w-2 h-2 rounded-full"
                        style={{ backgroundColor: brand }}
                      />
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.8px] font-bold text-slate-950">
                          {exp.role}
                        </h3>
                        <span className="text-[10px] font-semibold text-slate-500 tabular-nums shrink-0">
                          {[exp.startDate, exp.current ? "Present" : exp.endDate]
                            .filter(Boolean)
                            .join(" – ")}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-semibold" style={{ color: brand }}>
                        {[exp.company, exp.location].filter(Boolean).join(" · ")}
                      </p>
                      <ul className="space-y-0.5 text-[10.8px] text-slate-700 list-disc list-inside">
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
                <h2
                  className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] pb-1.5 border-b-2"
                  style={{ color: brand, borderColor: brand }}
                >
                  Education
                </h2>
                <div className="space-y-2.5">
                  {validEdu.map((edu) => (
                    <div key={edu.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold text-slate-900">
                          {edu.degree}
                        </h3>
                        <span className="text-[10px] font-semibold text-slate-500 tabular-nums shrink-0">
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

            {(validProjects.length > 0 || validAwards.length > 0 || validRefs.length > 0) && (
              <section className="space-y-2">
                <h2
                  className="text-[11.5px] font-extrabold uppercase tracking-[0.16em] pb-1.5 border-b-2"
                  style={{ color: brand, borderColor: brand }}
                >
                  Projects, Awards &amp; References
                </h2>
                <div className="space-y-1.5 text-[10.8px] text-slate-700">
                  {validProjects.map((p) => (
                    <p key={p.id}>
                      <span className="font-bold text-slate-900">{p.name}:</span>{" "}
                      {p.description}
                    </p>
                  ))}
                  {validAwards.map((a) => (
                    <p key={a.id}>
                      <span className="font-bold text-slate-900">{a.title}</span>
                      {a.issuer ? ` — ${a.issuer}` : ""}
                    </p>
                  ))}
                  {validRefs.map((ref) => (
                    <p key={ref.id}>
                      <span className="font-bold text-slate-900">Reference: {ref.name}</span>
                      {ref.title ? `, ${ref.title}` : ""}
                      {ref.contact ? ` · ${ref.contact}` : ""}
                    </p>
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
  // 5G. MODERN TIMELINE — Split Contrast Hero + Vertical Accent Bar Headings
  // =========================================================================
  if (template === "slate-timeline") {
    const accentColor = isWhite ? "#0F172A" : isOriginal ? "#0284C7" : palette.hex;
    const heroBg = isWhite ? "#FFFFFF" : "#0F172A";
    const heroText = isWhite ? "text-slate-950" : "text-white";
    const heroMeta = isWhite ? "text-slate-600" : "text-slate-300";
    const railBg = isWhite ? "#F8FAFC" : isOriginal ? "#F1F5F9" : palette.softBg;

    return (
      <div
        dir={direction}
        className="cv-sheet-page cv-sheet-slate urdu-friendly bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.16)] border border-slate-200/80 flex flex-col overflow-hidden"
      >
        <header
          className={`px-9 py-7 flex items-center gap-7 border-b-[5px] ${heroText}`}
          style={{ backgroundColor: heroBg, borderColor: accentColor }}
        >
          {showPhotoSlot && (
            <div
              className="w-32 h-32 rounded-full border-[3px] p-0.5 bg-white shadow-xl overflow-hidden shrink-0"
              style={{ borderColor: accentColor }}
            >
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full rounded-full"
              />
            </div>
          )}

          <div className="flex-1 min-w-0">
            <h1
              className={`text-[30px] font-extrabold tracking-tight leading-tight ${heroText}`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p
              className="text-[12.5px] font-bold uppercase tracking-wider mt-1"
              style={{ color: isWhite ? "#334155" : accentColor }}
            >
              {personal.jobTitle || "Target Professional Title"}
            </p>
            <div className={`mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[10.5px] ${heroMeta}`}>
              {personal.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3 h-3 shrink-0" /> {personal.phone}
                </span>
              )}
              {personal.email && (
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Mail className="w-3 h-3 shrink-0" /> {personal.email}
                </span>
              )}
              {personal.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 shrink-0" /> {personal.location}
                </span>
              )}
              {personal.website && (
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Globe className="w-3 h-3 shrink-0" /> {personal.website}
                </span>
              )}
            </div>
          </div>
        </header>

        <div className="flex-1 grid grid-cols-[1fr_68mm]">
          {/* Left Main Content Column */}
          <main className="p-8 space-y-5">
            {summary.trim() && (
              <section className="space-y-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-1.5 h-5 rounded-sm" style={{ backgroundColor: accentColor }} />
                  <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-900">
                    Executive Profile
                  </h2>
                </div>
                <p className="text-[11px] leading-[1.6] text-slate-700">
                  {summary}
                </p>
              </section>
            )}

            {validExp.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-1.5 h-5 rounded-sm" style={{ backgroundColor: accentColor }} />
                  <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-900">
                    Work Experience
                  </h2>
                </div>
                <div className="space-y-3.5">
                  {validExp.map((exp) => (
                    <div key={exp.id} className="avoid-break space-y-1 pb-2.5 border-b border-slate-100 last:border-b-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold text-slate-950">
                          {exp.role}
                        </h3>
                        <span className="text-[10px] font-semibold text-slate-500 tabular-nums shrink-0">
                          {[exp.startDate, exp.current ? "Present" : exp.endDate]
                            .filter(Boolean)
                            .join(" – ")}
                        </span>
                      </div>
                      <p className="text-[10.5px] font-semibold" style={{ color: accentColor }}>
                        {[exp.company, exp.location].filter(Boolean).join(" · ")}
                      </p>
                      <ul className="space-y-0.5 text-[10.8px] text-slate-700 list-disc list-inside">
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
                <div className="flex items-center gap-2.5">
                  <span className="w-1.5 h-5 rounded-sm" style={{ backgroundColor: accentColor }} />
                  <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-900">
                    Education
                  </h2>
                </div>
                <div className="space-y-2.5">
                  {validEdu.map((edu) => (
                    <div key={edu.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-[11.5px] font-bold text-slate-900">
                          {edu.degree}
                        </h3>
                        <span className="text-[10px] font-semibold text-slate-500 tabular-nums shrink-0">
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

            {validProjects.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-1.5 h-5 rounded-sm" style={{ backgroundColor: accentColor }} />
                  <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-slate-900">
                    Key Projects
                  </h2>
                </div>
                <div className="space-y-1.5 text-[10.8px] text-slate-700">
                  {validProjects.map((p) => (
                    <p key={p.id}>
                      <span className="font-bold text-slate-900">{p.name}:</span>{" "}
                      {p.description}
                    </p>
                  ))}
                </div>
              </section>
            )}
          </main>

          {/* Right Soft-Tinted Details Column */}
          <aside
            className="p-6 border-s border-slate-200 space-y-5"
            style={{ backgroundColor: railBg }}
          >
            {skills.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-[12px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: accentColor, borderColor: accentColor }}
                >
                  Skills
                </h2>
                <ul className="space-y-1 text-[10.8px] text-slate-800 list-disc list-inside">
                  {skills.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </section>
            )}

            {validCerts.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-[12px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: accentColor, borderColor: accentColor }}
                >
                  Certifications
                </h2>
                <div className="space-y-1.5 text-[10.5px] text-slate-700">
                  {validCerts.map((c) => (
                    <div key={c.id}>
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-slate-600">
                        {[c.issuer, c.year].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {validAwards.length > 0 && (
              <section className="space-y-2">
                <h2
                  className="text-[12px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: accentColor, borderColor: accentColor }}
                >
                  Awards
                </h2>
                <div className="space-y-1.5 text-[10.5px] text-slate-700">
                  {validAwards.map((a) => (
                    <div key={a.id}>
                      <p className="font-bold text-slate-900">{a.title}</p>
                      <p className="text-slate-600">{a.issuer}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {languages.length > 0 && (
              <section className="space-y-1.5">
                <h2
                  className="text-[12px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: accentColor, borderColor: accentColor }}
                >
                  Languages
                </h2>
                <p className="text-[10.8px] text-slate-800">
                  {languages.join(" · ")}
                </p>
              </section>
            )}

            {validHobbies.length > 0 && (
              <section className="space-y-1.5">
                <h2
                  className="text-[12px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: accentColor, borderColor: accentColor }}
                >
                  Hobbies
                </h2>
                <p className="text-[10.8px] text-slate-800">
                  {validHobbies.join(" · ")}
                </p>
              </section>
            )}

            {validRefs.length > 0 && (
              <section className="space-y-1.5">
                <h2
                  className="text-[12px] font-extrabold uppercase tracking-wider pb-1 border-b-2"
                  style={{ color: accentColor, borderColor: accentColor }}
                >
                  References
                </h2>
                <div className="space-y-1.5 text-[10.5px] text-slate-700">
                  {validRefs.map((ref) => (
                    <div key={ref.id}>
                      <p className="font-bold text-slate-900">{ref.name}</p>
                      {ref.title && <p>{ref.title}</p>}
                      {ref.contact && <p>{ref.contact}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </aside>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. ROYAL BIODATA (Screenshot 60) — Royal Maroon / Pure White Ornamental Card
  // =========================================================================
  if (template === "royal-biodata") {
    const maroon = isWhite
      ? "#FFFFFF"
      : isOriginal
        ? "#5B0B13"
        : accent === "gold"
          ? "#453211"
          : palette.hex;
    const gold = isWhite ? "#B48936" : "#E8C37A";
    const rowLabelClass = isWhite ? "text-slate-900" : "text-white/90";
    const rowValueClass = isWhite ? "text-slate-700" : "text-white";
    const highestDegree =
      validEdu.length > 0
        ? [validEdu[0].degree, validEdu[0].institution]
            .filter(Boolean)
            .join(", ")
        : "";

    return (
      <div
        dir={direction}
        className={`cv-sheet-page cv-sheet-royal urdu-friendly w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.22)] border relative overflow-hidden p-9 flex flex-col gap-6 ${
          isWhite
            ? "text-slate-900 border-slate-300"
            : "text-white border-amber-200/30"
        }`}
        style={{ backgroundColor: maroon }}
      >
        {/* Ornamental Gold Corners */}
        <GoldOrnamentCorner className="w-16 h-16 absolute top-3 start-3 pointer-events-none" color={gold} />
        <GoldOrnamentCorner className="w-16 h-16 absolute top-3 end-3 -scale-x-100 pointer-events-none" color={gold} />
        <GoldOrnamentCorner className="w-16 h-16 absolute bottom-3 start-3 -scale-y-100 pointer-events-none" color={gold} />
        <GoldOrnamentCorner className="w-16 h-16 absolute bottom-3 end-3 scale-[-1] pointer-events-none" color={gold} />

        {/* Subtle Top Center Crest + Gold Name */}
        <header className="text-center pt-2 space-y-1">
          <div
            className="text-xs tracking-[0.35em] uppercase"
            style={{ color: gold }}
          >
            ❧ Personal Biodata ❧
          </div>
          <h1
            className="text-[32px] font-bold tracking-wide"
            style={{ color: gold, fontFamily: "var(--font-serif-editorial)" }}
          >
            {personal.fullName || "Your Full Name"}
          </h1>
          {personal.jobTitle && (
            <p className={`text-xs font-medium ${isWhite ? "text-slate-600" : "text-amber-100/85"}`}>
              {personal.jobTitle}
            </p>
          )}
        </header>

        {/* Top Photo + Personal Info Grid */}
        <div className="grid grid-cols-[44mm_1fr] gap-7 items-start pt-1">
          {showPhotoSlot ? (
            <div
              className={`w-40 h-52 rounded-2xl border-[3px] p-1 shadow-xl overflow-hidden shrink-0 ${
                isWhite ? "bg-slate-50" : "bg-white/10"
              }`}
              style={{ borderColor: gold }}
            >
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-full h-full rounded-xl"
                fallbackBg={isWhite ? "bg-slate-200 text-slate-800" : "bg-white/15 text-[#E8C37A]"}
              />
            </div>
          ) : (
            <div />
          )}

          <section className="space-y-2">
            <h2
              className="text-[14px] font-bold uppercase tracking-wider pb-1 border-b"
              style={{ color: gold, borderColor: isWhite ? "#E2E8F0" : "rgba(232,195,122,0.4)" }}
            >
              Personal Info
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Name" value={personal.fullName} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Date of Birth" value={biodata?.dob} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Gender" value={biodata?.gender} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Marital Status" value={biodata?.maritalStatus} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Religion" value={biodata?.religion} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Community / Caste" value={biodata?.caste} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Height" value={biodata?.height} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Complexion" value={biodata?.complexion} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Blood Group" value={biodata?.bloodGroup} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Profession" value={personal.jobTitle} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Highest Degree" value={highestDegree} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Annual Income" value={biodata?.annualIncome} labelClass={rowLabelClass} valueClass={rowValueClass} />
            </div>
          </section>
        </div>

        {/* Lower Details */}
        <div className="ps-12 space-y-5">
          {(biodata?.fatherName ||
            biodata?.motherName ||
            biodata?.siblings) && (
            <section className="space-y-2">
              <h2 className="text-[14px] font-bold tracking-wide" style={{ color: gold }}>
                Family Details
              </h2>
              <div className="space-y-1">
                <ColonPairRow label="Father's Name" value={biodata?.fatherName} labelClass={rowLabelClass} valueClass={rowValueClass} />
                <ColonPairRow label="Father's Job" value={biodata?.fatherJob} labelClass={rowLabelClass} valueClass={rowValueClass} />
                <ColonPairRow label="Mother's Name" value={biodata?.motherName} labelClass={rowLabelClass} valueClass={rowValueClass} />
                <ColonPairRow label="Mother's Job" value={biodata?.motherJob} labelClass={rowLabelClass} valueClass={rowValueClass} />
                <ColonPairRow label="Siblings" value={biodata?.siblings} labelClass={rowLabelClass} valueClass={rowValueClass} />
              </div>
            </section>
          )}

          {validEdu.length > 0 && (
            <section className="space-y-1.5">
              <h2 className="text-[14px] font-bold tracking-wide" style={{ color: gold }}>
                Education &amp; Career
              </h2>
              <div className={`space-y-1 text-[11px] ${rowValueClass}`}>
                {validEdu.map((edu) => (
                  <p key={edu.id}>
                    <span className="font-semibold" style={{ color: gold }}>
                      {edu.degree}
                    </span>
                    {edu.institution ? ` — ${edu.institution}` : ""}
                    {edu.year ? ` (${edu.year})` : ""}
                  </p>
                ))}
                {validExp.slice(0, 2).map((exp) => (
                  <p key={exp.id}>
                    <span className="font-semibold" style={{ color: gold }}>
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
              <h2 className="text-[14px] font-bold tracking-wide" style={{ color: gold }}>
                Hobbies &amp; Interests
              </h2>
              <div className="space-y-1">
                <ColonPairRow label="Hobbies" value={validHobbies.join(", ")} labelClass={rowLabelClass} valueClass={rowValueClass} />
                <ColonPairRow label="Languages" value={languages.join(", ")} labelClass={rowLabelClass} valueClass={rowValueClass} />
              </div>
            </section>
          )}

          <section className="space-y-1.5">
            <h2 className="text-[14px] font-bold uppercase tracking-wide" style={{ color: gold }}>
              Contact Details
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Phone" value={personal.phone} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Email" value={personal.email} labelClass={rowLabelClass} valueClass={rowValueClass} />
              <ColonPairRow label="Address" value={personal.location} labelClass={rowLabelClass} valueClass={rowValueClass} />
            </div>
          </section>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. GOLD & SLATE BIODATA (Screenshot 62) — Ochre Gold / Pure White Split
  // =========================================================================
  const ochre = isWhite ? "#FFFFFF" : isOriginal ? "#B48936" : palette.hex;
  const charcoal = isWhite ? "#F8FAFC" : "#222222";
  const headerTopBg = isWhite ? "#F1F5F9" : "#4F473E";
  const headerWaveFill = isWhite ? "#FFFFFF" : "#FAF3EB";
  const colText = isWhite ? "text-slate-900" : "text-white";
  const colSub = isWhite ? "text-slate-600" : "text-white/90";
  const colDivider = isWhite ? "border-slate-300" : "border-white/35";
  const pairLabelClass = isWhite ? "text-slate-900" : "text-white/90";
  const pairValueClass = isWhite ? "text-slate-700" : "text-white";

  return (
    <div
      dir={direction}
      className={`cv-sheet-page cv-sheet-gold-slate urdu-friendly bg-white w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.2)] border border-slate-200/80 flex flex-col overflow-hidden ${colText}`}
    >
      {/* Top Curved Wave Banner */}
      <header
        className="relative h-44 px-9 flex items-center justify-between overflow-hidden shrink-0"
        style={{ backgroundColor: headerTopBg }}
      >
        <svg
          viewBox="0 0 800 180"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0 135 Q 240 165, 520 75 T 800 15 L 800 180 L 0 180 Z"
            fill={headerWaveFill}
          />
        </svg>

        <div className="relative z-10 max-w-[115mm]">
          <h1
            className={`text-[32px] font-extrabold tracking-tight drop-shadow-sm leading-tight ${
              isWhite ? "text-slate-950" : "text-white"
            }`}
            style={{ fontFamily: "var(--font-display)" }}
          >
            {personal.fullName || "Your Full Name"}
          </h1>
          {personal.jobTitle && (
            <p className={`text-[12px] font-semibold mt-1 ${isWhite ? "text-slate-600" : "text-amber-100"}`}>
              {personal.jobTitle}
            </p>
          )}
        </div>

        {showPhotoSlot && (
          <div
            className="relative z-10 w-36 h-36 rounded-full border-[6px] overflow-hidden shadow-xl shrink-0 bg-white"
            style={{ borderColor: isWhite ? "#CBD5E1" : ochre }}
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
      <div className={`flex-1 grid grid-cols-2 ${isWhite ? "border-t border-slate-200" : ""}`}>
        {/* Left Ochre / White Column */}
        <div
          className={`p-7 space-y-5 ${colText} ${isWhite ? "border-e border-slate-200" : ""}`}
          style={{ backgroundColor: ochre }}
        >
          <section className="space-y-2.5">
            <h2 className={`text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b pb-1 ${colDivider}`}>
              <Users className="w-4 h-4" />
              <span>Family Details</span>
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Father's Name" value={biodata?.fatherName} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Father's Job" value={biodata?.fatherJob} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Mother's Name" value={biodata?.motherName} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Mother's Job" value={biodata?.motherJob} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Siblings" value={biodata?.siblings} labelClass={pairLabelClass} valueClass={pairValueClass} />
            </div>
          </section>

          {validEdu.length > 0 && (
            <section className="space-y-2.5">
              <h2 className={`text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b pb-1 ${colDivider}`}>
                <GraduationCap className="w-4 h-4" />
                <span>Education</span>
              </h2>
              <div className="space-y-2">
                {validEdu.map((edu) => (
                  <div key={edu.id} className="text-[11px] leading-snug">
                    <p className="font-bold">{edu.degree}</p>
                    <p className={colSub}>
                      {[edu.institution, edu.year].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(skills.length > 0 || validCerts.length > 0) && (
            <section className="space-y-2">
              <h2 className={`text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b pb-1 ${colDivider}`}>
                <Award className="w-4 h-4" />
                <span>Skills &amp; Qualifications</span>
              </h2>
              <p className={`text-[11px] leading-relaxed ${pairValueClass}`}>
                {skills.join(" · ")}
              </p>
              {validCerts.map((c) => (
                <p key={c.id} className={`text-[10.5px] ${colSub}`}>
                  {c.name} {c.year ? `(${c.year})` : ""}
                </p>
              ))}
            </section>
          )}

          {validHobbies.length > 0 && (
            <section className="space-y-2">
              <h2 className={`text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b pb-1 ${colDivider}`}>
                <Heart className="w-4 h-4" />
                <span>Hobbies &amp; Interests</span>
              </h2>
              <div className="space-y-1">
                <ColonPairRow label="Hobbies" value={validHobbies.join(", ")} labelClass={pairLabelClass} valueClass={pairValueClass} />
                <ColonPairRow label="Languages" value={languages.join(", ")} labelClass={pairLabelClass} valueClass={pairValueClass} />
              </div>
            </section>
          )}
        </div>

        {/* Right Charcoal / Soft Slate Column */}
        <div
          className={`p-7 space-y-5 ${colText}`}
          style={{ backgroundColor: charcoal }}
        >
          <section className="space-y-2.5">
            <h2 className={`text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b pb-1 ${colDivider}`}>
              <User className="w-4 h-4" />
              <span>Personal Info</span>
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Name" value={personal.fullName} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Date of Birth" value={biodata?.dob} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Gender" value={biodata?.gender} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Marital Status" value={biodata?.maritalStatus} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Religion" value={biodata?.religion} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Community" value={biodata?.caste} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Height" value={biodata?.height} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Complexion" value={biodata?.complexion} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Blood Group" value={biodata?.bloodGroup} labelClass={pairLabelClass} valueClass={pairValueClass} />
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className={`text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b pb-1 ${colDivider}`}>
              <Home className="w-4 h-4" />
              <span>Contact Details</span>
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Phone" value={personal.phone} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Email" value={personal.email} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Address" value={personal.location} labelClass={pairLabelClass} valueClass={pairValueClass} />
              <ColonPairRow label="Website" value={personal.website} labelClass={pairLabelClass} valueClass={pairValueClass} />
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className={`text-[12.5px] font-bold uppercase tracking-wider flex items-center gap-2 border-b pb-1 ${colDivider}`}>
              <Briefcase className="w-4 h-4" />
              <span>Career &amp; Experience</span>
            </h2>
            <div className="space-y-1">
              <ColonPairRow label="Job Title" value={personal.jobTitle} labelClass={pairLabelClass} valueClass={pairValueClass} />
              {validExp[0] && (
                <ColonPairRow label="Company" value={validExp[0].company} labelClass={pairLabelClass} valueClass={pairValueClass} />
              )}
              <ColonPairRow label="Annual Income" value={biodata?.annualIncome} labelClass={pairLabelClass} valueClass={pairValueClass} />
            </div>
            {validExp.length > 0 && (
              <div className={`pt-1 space-y-2 text-[10.5px] ${colSub}`}>
                {validExp.map((exp) => (
                  <div key={exp.id}>
                    <p className={`font-bold ${colText}`}>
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
