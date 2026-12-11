import { useState } from "react";
import type { AccentColorId, CVData, TemplateId } from "../types/cv";
import { ACCENT_COLORS } from "../data/sampleCV";

interface CVPreviewSheetProps {
  cv: CVData;
  template: TemplateId;
  accent: AccentColorId;
}

function CandidatePhoto({
  photoUrl,
  fullName,
  className,
}: {
  photoUrl: string;
  fullName: string;
  className: string;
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
        className={`${className} flex items-center justify-center bg-slate-200 text-slate-600 font-semibold tracking-wide select-none`}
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

export function CVPreviewSheet({ cv, template, accent }: CVPreviewSheetProps) {
  const palette = ACCENT_COLORS[accent];
  const { personal, summary, experience, education, skills, languages, projects } = cv;

  const contactItems = [
    personal.email,
    personal.phone,
    personal.location,
    personal.website,
    personal.linkedin,
  ].filter((item) => Boolean(item && item.trim()));

  const hasExp = experience.some((e) => e.role.trim() || e.company.trim());
  const hasEdu = education.some((e) => e.institution.trim() || e.degree.trim());
  const hasProjects = projects.some((p) => p.name.trim() || p.description.trim());
  const hasPhoto = Boolean(personal.showPhoto && personal.photoUrl);

  // Template 4: Photo Sidebar Layout
  if (template === "sidebar") {
    return (
      <div
        className="cv-sheet-page bg-white text-slate-900 w-[210mm] min-h-[297mm] shadow-[0_20px_50px_rgba(15,23,42,0.12)] border border-slate-200/80 grid grid-cols-[68mm_1fr] overflow-hidden"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        {/* Left Sidebar */}
        <aside
          className="p-8 text-white flex flex-col gap-6"
          style={{ backgroundColor: palette.hex }}
        >
          {hasPhoto && (
            <CandidatePhoto
              photoUrl={personal.photoUrl}
              fullName={personal.fullName}
              className="w-28 h-28 rounded-xl border-2 border-white/25 shrink-0"
            />
          )}

          <div>
            <h1
              className="text-2xl font-bold tracking-tight leading-tight text-white"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className="text-xs font-medium text-white/80 mt-1.5 leading-snug">
              {personal.jobTitle || "Target Professional Title"}
            </p>
          </div>

          <div className="border-t border-white/15 pt-4">
            <h2 className="text-[11px] font-semibold tracking-wider text-white/65 uppercase mb-2.5">
              Contact
            </h2>
            <ul className="space-y-1.5 text-[11.5px] text-white/90 break-words">
              {contactItems.length > 0 ? (
                contactItems.map((item, i) => <li key={i}>{item}</li>)
              ) : (
                <li className="text-white/50">Add contact info</li>
              )}
            </ul>
          </div>

          {skills.length > 0 && (
            <div className="border-t border-white/15 pt-4">
              <h2 className="text-[11px] font-semibold tracking-wider text-white/65 uppercase mb-2.5">
                Core Skills
              </h2>
              <div className="text-[11.5px] text-white/90 leading-relaxed">
                {skills.join(" · ")}
              </div>
            </div>
          )}

          {hasEdu && (
            <div className="border-t border-white/15 pt-4">
              <h2 className="text-[11px] font-semibold tracking-wider text-white/65 uppercase mb-2.5">
                Education
              </h2>
              <div className="space-y-3">
                {education
                  .filter((e) => e.institution.trim() || e.degree.trim())
                  .map((edu) => (
                    <div key={edu.id} className="avoid-break">
                      <p className="text-[12px] font-semibold text-white leading-snug">
                        {edu.degree}
                      </p>
                      <p className="text-[11px] text-white/80 mt-0.5">
                        {edu.institution}
                      </p>
                      <p className="text-[10.5px] text-white/65 tabular-nums mt-0.5">
                        {[edu.year, edu.location].filter(Boolean).join(" · ")}
                      </p>
                      {edu.details && (
                        <p className="text-[10.5px] text-white/75 mt-1">{edu.details}</p>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {languages.length > 0 && (
            <div className="border-t border-white/15 pt-4">
              <h2 className="text-[11px] font-semibold tracking-wider text-white/65 uppercase mb-2">
                Languages
              </h2>
              <p className="text-[11.5px] text-white/90 leading-relaxed">
                {languages.join(" · ")}
              </p>
            </div>
          )}
        </aside>

        {/* Main Column */}
        <main className="p-9 flex flex-col gap-6">
          {summary.trim() && (
            <section>
              <h2
                className="text-xs font-semibold tracking-wider uppercase pb-1.5 border-b border-slate-200 mb-2.5"
                style={{ color: palette.hex }}
              >
                Profile
              </h2>
              <p className="text-[12.5px] leading-[1.6] text-slate-700">{summary}</p>
            </section>
          )}

          {hasExp && (
            <section>
              <h2
                className="text-xs font-semibold tracking-wider uppercase pb-1.5 border-b border-slate-200 mb-3"
                style={{ color: palette.hex }}
              >
                Experience
              </h2>
              <div className="space-y-4">
                {experience
                  .filter((e) => e.role.trim() || e.company.trim())
                  .map((exp) => (
                    <article key={exp.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-[13.5px] font-semibold text-slate-900">
                          {exp.role || "Role Title"}
                        </h3>
                        <span className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                          {[exp.startDate, exp.current ? "Present" : exp.endDate]
                            .filter(Boolean)
                            .join(" – ")}
                        </span>
                      </div>
                      <p className="text-[12px] font-medium text-slate-600 mt-0.5">
                        {[exp.company, exp.location].filter(Boolean).join(" · ")}
                      </p>
                      {exp.bullets.some((b) => b.trim()) && (
                        <ul className="mt-2 space-y-1 list-disc pl-4 text-[12px] leading-[1.55] text-slate-700">
                          {exp.bullets
                            .filter((b) => b.trim())
                            .map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                        </ul>
                      )}
                    </article>
                  ))}
              </div>
            </section>
          )}

          {hasProjects && (
            <section>
              <h2
                className="text-xs font-semibold tracking-wider uppercase pb-1.5 border-b border-slate-200 mb-3"
                style={{ color: palette.hex }}
              >
                Selected Projects
              </h2>
              <div className="space-y-3">
                {projects
                  .filter((p) => p.name.trim() || p.description.trim())
                  .map((proj) => (
                    <article key={proj.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-[13px] font-semibold text-slate-900">
                          {proj.name}
                          {proj.subtitle && (
                            <span className="font-normal text-slate-500">
                              {" "}
                              — {proj.subtitle}
                            </span>
                          )}
                        </h3>
                        {proj.year && (
                          <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                            {proj.year}
                          </span>
                        )}
                      </div>
                      {proj.description && (
                        <p className="text-[12px] leading-[1.55] text-slate-700 mt-1">
                          {proj.description}
                        </p>
                      )}
                    </article>
                  ))}
              </div>
            </section>
          )}
        </main>
      </div>
    );
  }

  // Template 2: Classic Editorial (Cormorant Garamond + Plus Jakarta Sans)
  if (template === "classic") {
    return (
      <div
        className="cv-sheet-page bg-white text-slate-900 w-[210mm] min-h-[297mm] px-[18mm] py-[16mm] shadow-[0_20px_50px_rgba(15,23,42,0.12)] border border-slate-200/80 flex flex-col gap-5"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <header className="border-b pb-4" style={{ borderColor: palette.hex }}>
          <div className="flex items-center justify-between gap-6">
            <div>
              <h1
                className="text-[32px] font-semibold tracking-tight leading-none text-slate-950"
                style={{ fontFamily: "var(--font-serif-editorial)" }}
              >
                {personal.fullName || "Your Full Name"}
              </h1>
              <p
                className="text-[14px] font-medium mt-1.5"
                style={{ color: palette.hex }}
              >
                {personal.jobTitle || "Target Professional Title"}
              </p>
            </div>
            {hasPhoto && (
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-16 h-16 rounded-full border border-slate-200 shrink-0"
              />
            )}
          </div>
          {contactItems.length > 0 && (
            <div className="mt-3 text-[11.5px] text-slate-600 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              {contactItems.map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-2.5">
                  {idx > 0 && <span className="text-slate-300">·</span>}
                  <span>{item}</span>
                </span>
              ))}
            </div>
          )}
        </header>

        {summary.trim() && (
          <section>
            <h2
              className="text-[12px] font-semibold tracking-wider uppercase mb-1.5"
              style={{ color: palette.hex }}
            >
              Professional Summary
            </h2>
            <p className="text-[12.5px] leading-[1.6] text-slate-700">{summary}</p>
          </section>
        )}

        {hasExp && (
          <section>
            <h2
              className="text-[12px] font-semibold tracking-wider uppercase border-b border-slate-200 pb-1 mb-3"
              style={{ color: palette.hex }}
            >
              Experience
            </h2>
            <div className="space-y-4">
              {experience
                .filter((e) => e.role.trim() || e.company.trim())
                .map((exp) => (
                  <article key={exp.id} className="avoid-break">
                    <div className="flex items-baseline justify-between gap-4">
                      <div>
                        <span className="text-[13.5px] font-semibold text-slate-900">
                          {exp.role || "Role Title"}
                        </span>
                        {exp.company && (
                          <span className="text-[13px] text-slate-600">
                            {" "}
                            · {exp.company}
                          </span>
                        )}
                      </div>
                      <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                        {[
                          exp.location,
                          [exp.startDate, exp.current ? "Present" : exp.endDate]
                            .filter(Boolean)
                            .join(" – "),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    {exp.bullets.some((b) => b.trim()) && (
                      <ul className="mt-1.5 space-y-1 list-disc pl-4 text-[12px] leading-[1.55] text-slate-700">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                      </ul>
                    )}
                  </article>
                ))}
            </div>
          </section>
        )}

        {hasProjects && (
          <section>
            <h2
              className="text-[12px] font-semibold tracking-wider uppercase border-b border-slate-200 pb-1 mb-2.5"
              style={{ color: palette.hex }}
            >
              Projects & Publications
            </h2>
            <div className="space-y-2.5">
              {projects
                .filter((p) => p.name.trim() || p.description.trim())
                .map((proj) => (
                  <article key={proj.id} className="avoid-break">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="text-[13px] font-semibold text-slate-900">
                        {proj.name}
                        {proj.subtitle && (
                          <span className="font-normal text-slate-600">
                            {" "}
                            · {proj.subtitle}
                          </span>
                        )}
                      </h3>
                      {proj.year && (
                        <span className="text-[11.5px] text-slate-500 tabular-nums shrink-0">
                          {proj.year}
                        </span>
                      )}
                    </div>
                    {proj.description && (
                      <p className="text-[12px] leading-[1.55] text-slate-700 mt-0.5">
                        {proj.description}
                      </p>
                    )}
                  </article>
                ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-2 gap-8 pt-1">
          {hasEdu && (
            <section>
              <h2
                className="text-[12px] font-semibold tracking-wider uppercase border-b border-slate-200 pb-1 mb-2.5"
                style={{ color: palette.hex }}
              >
                Education
              </h2>
              <div className="space-y-2.5">
                {education
                  .filter((e) => e.institution.trim() || e.degree.trim())
                  .map((edu) => (
                    <div key={edu.id} className="avoid-break">
                      <p className="text-[12.5px] font-semibold text-slate-900">
                        {edu.degree}
                      </p>
                      <p className="text-[12px] text-slate-600">{edu.institution}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {[edu.year, edu.location, edu.details]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  ))}
              </div>
            </section>
          )}

          {(skills.length > 0 || languages.length > 0) && (
            <section>
              <h2
                className="text-[12px] font-semibold tracking-wider uppercase border-b border-slate-200 pb-1 mb-2.5"
                style={{ color: palette.hex }}
              >
                Skills & Languages
              </h2>
              {skills.length > 0 && (
                <p className="text-[12px] leading-[1.65] text-slate-700">
                  {skills.join(" · ")}
                </p>
              )}
              {languages.length > 0 && (
                <p className="text-[11.5px] text-slate-600 mt-2">
                  <span className="font-medium text-slate-800">Languages: </span>
                  {languages.join(" · ")}
                </p>
              )}
            </section>
          )}
        </div>
      </div>
    );
  }

  // Template 3: Swiss Grid (Minimalist ATS)
  if (template === "swiss") {
    return (
      <div
        className="cv-sheet-page bg-white text-slate-900 w-[210mm] min-h-[297mm] px-[18mm] py-[16mm] shadow-[0_20px_50px_rgba(15,23,42,0.12)] border border-slate-200/80 flex flex-col gap-5"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <header className="flex items-start justify-between gap-6 border-b-2 pb-4" style={{ borderColor: palette.hex }}>
          <div>
            <h1
              className="text-[28px] font-bold tracking-tight text-slate-950 leading-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {personal.fullName || "Your Full Name"}
            </h1>
            <p className="text-[13.5px] font-medium text-slate-600 mt-0.5">
              {personal.jobTitle || "Target Professional Title"}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right text-[11px] text-slate-600 space-y-0.5 tabular-nums">
              {personal.email && <div>{personal.email}</div>}
              {personal.phone && <div>{personal.phone}</div>}
              {(personal.location || personal.website) && (
                <div>{[personal.location, personal.website].filter(Boolean).join(" · ")}</div>
              )}
              {personal.linkedin && <div>{personal.linkedin}</div>}
            </div>
            {hasPhoto && (
              <CandidatePhoto
                photoUrl={personal.photoUrl}
                fullName={personal.fullName}
                className="w-14 h-14 rounded-lg border border-slate-200 shrink-0"
              />
            )}
          </div>
        </header>

        {summary.trim() && (
          <section className="grid grid-cols-[36mm_1fr] gap-5 border-b border-slate-200 pb-4">
            <h2
              className="text-[11px] font-semibold tracking-wider uppercase pt-0.5"
              style={{ color: palette.hex }}
            >
              Summary
            </h2>
            <p className="text-[12.5px] leading-[1.6] text-slate-700">{summary}</p>
          </section>
        )}

        {hasExp && (
          <section className="grid grid-cols-[36mm_1fr] gap-5 border-b border-slate-200 pb-4">
            <h2
              className="text-[11px] font-semibold tracking-wider uppercase pt-0.5"
              style={{ color: palette.hex }}
            >
              Experience
            </h2>
            <div className="space-y-4">
              {experience
                .filter((e) => e.role.trim() || e.company.trim())
                .map((exp) => (
                  <article key={exp.id} className="avoid-break">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[13px] font-semibold text-slate-900">
                        {exp.role || "Role Title"} —{" "}
                        <span className="font-medium text-slate-700">{exp.company}</span>
                      </h3>
                      <span
                        className="text-[10.5px] text-slate-500 tabular-nums shrink-0"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {[exp.startDate, exp.current ? "Present" : exp.endDate]
                          .filter(Boolean)
                          .join(" - ")}
                      </span>
                    </div>
                    {exp.location && (
                      <p className="text-[11px] text-slate-500 mt-0.5">{exp.location}</p>
                    )}
                    {exp.bullets.some((b) => b.trim()) && (
                      <ul className="mt-1.5 space-y-1 list-disc pl-4 text-[12px] leading-[1.55] text-slate-700">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                      </ul>
                    )}
                  </article>
                ))}
            </div>
          </section>
        )}

        {hasProjects && (
          <section className="grid grid-cols-[36mm_1fr] gap-5 border-b border-slate-200 pb-4">
            <h2
              className="text-[11px] font-semibold tracking-wider uppercase pt-0.5"
              style={{ color: palette.hex }}
            >
              Projects
            </h2>
            <div className="space-y-2.5">
              {projects
                .filter((p) => p.name.trim() || p.description.trim())
                .map((proj) => (
                  <article key={proj.id} className="avoid-break">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-[12.5px] font-semibold text-slate-900">
                        {proj.name}
                        {proj.subtitle && (
                          <span className="font-normal text-slate-500">
                            {" "}
                            · {proj.subtitle}
                          </span>
                        )}
                      </h3>
                      {proj.year && (
                        <span
                          className="text-[10.5px] text-slate-500 tabular-nums shrink-0"
                          style={{ fontFamily: "var(--font-mono)" }}
                        >
                          {proj.year}
                        </span>
                      )}
                    </div>
                    {proj.description && (
                      <p className="text-[12px] leading-[1.55] text-slate-700 mt-0.5">
                        {proj.description}
                      </p>
                    )}
                  </article>
                ))}
            </div>
          </section>
        )}

        {hasEdu && (
          <section className="grid grid-cols-[36mm_1fr] gap-5 border-b border-slate-200 pb-4">
            <h2
              className="text-[11px] font-semibold tracking-wider uppercase pt-0.5"
              style={{ color: palette.hex }}
            >
              Education
            </h2>
            <div className="space-y-2.5">
              {education
                .filter((e) => e.institution.trim() || e.degree.trim())
                .map((edu) => (
                  <div key={edu.id} className="avoid-break flex items-baseline justify-between gap-4">
                    <div>
                      <p className="text-[12.5px] font-semibold text-slate-900">
                        {edu.degree}
                      </p>
                      <p className="text-[11.5px] text-slate-600">
                        {[edu.institution, edu.location, edu.details]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {edu.year && (
                      <span
                        className="text-[10.5px] text-slate-500 tabular-nums shrink-0"
                        style={{ fontFamily: "var(--font-mono)" }}
                      >
                        {edu.year}
                      </span>
                    )}
                  </div>
                ))}
            </div>
          </section>
        )}

        {(skills.length > 0 || languages.length > 0) && (
          <section className="grid grid-cols-[36mm_1fr] gap-5">
            <h2
              className="text-[11px] font-semibold tracking-wider uppercase pt-0.5"
              style={{ color: palette.hex }}
            >
              Capabilities
            </h2>
            <div className="space-y-1.5 text-[12px] text-slate-700">
              {skills.length > 0 && <p>{skills.join(" · ")}</p>}
              {languages.length > 0 && (
                <p className="text-[11.5px] text-slate-500">
                  Languages: {languages.join(" · ")}
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    );
  }

  // Template 1 (Default): Executive Structured 2-Column
  return (
    <div
      className="cv-sheet-page bg-white text-slate-900 w-[210mm] min-h-[297mm] px-[17mm] py-[15mm] shadow-[0_20px_50px_rgba(15,23,42,0.12)] border border-slate-200/80 flex flex-col gap-5"
      style={{ fontFamily: "var(--font-sans)" }}
    >
      {/* Executive Header */}
      <header
        className="pb-4 border-b flex items-center justify-between gap-6"
        style={{ borderColor: "#E2E8F0" }}
      >
        <div className="min-w-0">
          <h1
            className="text-[29px] font-bold tracking-tight text-slate-950 leading-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {personal.fullName || "Your Full Name"}
          </h1>
          <p
            className="text-[14px] font-semibold mt-1"
            style={{ color: palette.hex }}
          >
            {personal.jobTitle || "Target Professional Title"}
          </p>
          {contactItems.length > 0 && (
            <div className="mt-2.5 text-[11.5px] text-slate-600 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              {contactItems.map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-2.5">
                  {idx > 0 && <span className="text-slate-300">·</span>}
                  <span>{item}</span>
                </span>
              ))}
            </div>
          )}
        </div>
        {hasPhoto && (
          <CandidatePhoto
            photoUrl={personal.photoUrl}
            fullName={personal.fullName}
            className="w-20 h-20 rounded-xl border border-slate-200 shrink-0"
          />
        )}
      </header>

      {/* Summary */}
      {summary.trim() && (
        <section>
          <p className="text-[12.5px] leading-[1.6] text-slate-700">{summary}</p>
        </section>
      )}

      {/* 2-Column Body */}
      <div className="grid grid-cols-[1fr_54mm] gap-8 items-start">
        {/* Main Experience & Projects */}
        <div className="space-y-5">
          {hasExp && (
            <section>
              <h2
                className="text-[11.5px] font-bold tracking-wider uppercase pb-1.5 border-b border-slate-200 mb-3"
                style={{ color: palette.hex }}
              >
                Work Experience
              </h2>
              <div className="space-y-4">
                {experience
                  .filter((e) => e.role.trim() || e.company.trim())
                  .map((exp) => (
                    <article key={exp.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-[13.5px] font-semibold text-slate-900">
                          {exp.role || "Role Title"}
                        </h3>
                        <span className="text-[11px] text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                          {[exp.startDate, exp.current ? "Present" : exp.endDate]
                            .filter(Boolean)
                            .join(" – ")}
                        </span>
                      </div>
                      <p className="text-[12px] font-medium text-slate-600 mt-0.5">
                        {[exp.company, exp.location].filter(Boolean).join(" · ")}
                      </p>
                      {exp.bullets.some((b) => b.trim()) && (
                        <ul className="mt-1.5 space-y-1 list-disc pl-4 text-[12px] leading-[1.55] text-slate-700">
                          {exp.bullets
                            .filter((b) => b.trim())
                            .map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                        </ul>
                      )}
                    </article>
                  ))}
              </div>
            </section>
          )}

          {hasProjects && (
            <section>
              <h2
                className="text-[11.5px] font-bold tracking-wider uppercase pb-1.5 border-b border-slate-200 mb-3"
                style={{ color: palette.hex }}
              >
                Selected Projects
              </h2>
              <div className="space-y-3">
                {projects
                  .filter((p) => p.name.trim() || p.description.trim())
                  .map((proj) => (
                    <article key={proj.id} className="avoid-break">
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-[13px] font-semibold text-slate-900">
                          {proj.name}
                          {proj.subtitle && (
                            <span className="font-normal text-slate-500">
                              {" "}
                              · {proj.subtitle}
                            </span>
                          )}
                        </h3>
                        {proj.year && (
                          <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                            {proj.year}
                          </span>
                        )}
                      </div>
                      {proj.description && (
                        <p className="text-[12px] leading-[1.55] text-slate-700 mt-1">
                          {proj.description}
                        </p>
                      )}
                    </article>
                  ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Rail: Skills, Education, Languages */}
        <aside className="space-y-5 border-l border-slate-100 pl-6">
          {skills.length > 0 && (
            <section>
              <h2
                className="text-[11.5px] font-bold tracking-wider uppercase pb-1.5 border-b border-slate-200 mb-2.5"
                style={{ color: palette.hex }}
              >
                Core Skills
              </h2>
              <ul className="space-y-1 text-[12px] text-slate-700">
                {skills.map((skill, idx) => (
                  <li key={idx} className="leading-snug">
                    {skill}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {hasEdu && (
            <section>
              <h2
                className="text-[11.5px] font-bold tracking-wider uppercase pb-1.5 border-b border-slate-200 mb-2.5"
                style={{ color: palette.hex }}
              >
                Education
              </h2>
              <div className="space-y-3">
                {education
                  .filter((e) => e.institution.trim() || e.degree.trim())
                  .map((edu) => (
                    <div key={edu.id} className="avoid-break">
                      <p className="text-[12px] font-semibold text-slate-900 leading-snug">
                        {edu.degree}
                      </p>
                      <p className="text-[11.5px] text-slate-600 mt-0.5">
                        {edu.institution}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {[edu.year, edu.location].filter(Boolean).join(" · ")}
                      </p>
                      {edu.details && (
                        <p className="text-[11px] text-slate-500 mt-1">{edu.details}</p>
                      )}
                    </div>
                  ))}
              </div>
            </section>
          )}

          {languages.length > 0 && (
            <section>
              <h2
                className="text-[11.5px] font-bold tracking-wider uppercase pb-1.5 border-b border-slate-200 mb-2"
                style={{ color: palette.hex }}
              >
                Languages
              </h2>
              <ul className="space-y-1 text-[12px] text-slate-700">
                {languages.map((lang, idx) => (
                  <li key={idx}>{lang}</li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
