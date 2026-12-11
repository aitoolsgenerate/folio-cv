import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { CVData, EducationItem, ExperienceItem, ProjectItem } from "../types/cv";
import { EMPTY_CV, SAMPLE_CV } from "../data/sampleCV";
import {
  enhanceExperienceBullets,
  generateFullCV,
  polishSummary,
  suggestSkills,
} from "../lib/cvApi";

interface EditorPanelProps {
  cv: CVData;
  onChange: (next: CVData) => void;
  onError: (msg: string) => void;
}

type SectionKey =
  | "personal"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects";

export function EditorPanel({ cv, onChange, onError }: EditorPanelProps) {
  const [openSection, setOpenSection] = useState<SectionKey>("personal");
  const [showAiBuilder, setShowAiBuilder] = useState(false);
  const [aiNotes, setAiNotes] = useState("");
  const [aiTargetRole, setAiTargetRole] = useState("");
  const [aiLanguage, setAiLanguage] = useState("English");
  const [isBuildingFull, setIsBuildingFull] = useState(false);

  const [isPolishingSummary, setIsPolishingSummary] = useState(false);
  const [enhancingExpId, setEnhancingExpId] = useState<string | null>(null);
  const [isSuggestingSkills, setIsSuggestingSkills] = useState(false);
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);

  const [newSkill, setNewSkill] = useState("");
  const [newLanguage, setNewLanguage] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleSection = (key: SectionKey) => {
    setOpenSection((prev) => (prev === key ? prev : key));
  };

  const updatePersonal = (patch: Partial<CVData["personal"]>) => {
    onChange({
      ...cv,
      personal: { ...cv.personal, ...patch },
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onError("Please choose an image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updatePersonal({ photoUrl: reader.result, showPhoto: true });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBuildFullCV = async () => {
    if (!aiNotes.trim()) {
      onError("Paste a short bio, existing resume text, or career notes first.");
      return;
    }
    setIsBuildingFull(true);
    try {
      const generated = await generateFullCV({
        prompt: aiNotes,
        targetRole: aiTargetRole.trim() || undefined,
        language: aiLanguage,
      });
      onChange({
        ...generated,
        personal: {
          ...generated.personal,
          photoUrl: cv.personal.photoUrl,
          showPhoto: cv.personal.showPhoto,
        },
      });
      setShowAiBuilder(false);
      setAiNotes("");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not generate CV.");
    } finally {
      setIsBuildingFull(false);
    }
  };

  const handlePolishSummary = async (mode: "polish" | "draft") => {
    setIsPolishingSummary(true);
    try {
      const result = await polishSummary({
        currentSummary: cv.summary,
        jobTitle: cv.personal.jobTitle,
        experience: cv.experience,
        skills: cv.skills,
        mode,
      });
      if (result) {
        onChange({ ...cv, summary: result });
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to refine summary.");
    } finally {
      setIsPolishingSummary(false);
    }
  };

  const handleEnhanceBullets = async (exp: ExperienceItem) => {
    setEnhancingExpId(exp.id);
    try {
      const bullets = await enhanceExperienceBullets({
        role: exp.role,
        company: exp.company,
        bullets: exp.bullets,
        targetRole: cv.personal.jobTitle,
      });
      if (bullets.length > 0) {
        onChange({
          ...cv,
          experience: cv.experience.map((item) =>
            item.id === exp.id ? { ...item, bullets } : item
          ),
        });
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to enhance bullets.");
    } finally {
      setEnhancingExpId(null);
    }
  };

  const handleSuggestSkills = async () => {
    setIsSuggestingSkills(true);
    try {
      const suggestions = await suggestSkills({
        jobTitle: cv.personal.jobTitle,
        existingSkills: cv.skills,
        experience: cv.experience,
      });
      setSuggestedSkills(suggestions.filter((s) => !cv.skills.includes(s)));
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to suggest skills.");
    } finally {
      setIsSuggestingSkills(false);
    }
  };

  const addExperience = () => {
    const next: ExperienceItem = {
      id: `exp-${Date.now()}`,
      company: "",
      role: "",
      location: "",
      startDate: "",
      endDate: "",
      current: false,
      bullets: [""],
    };
    onChange({ ...cv, experience: [next, ...cv.experience] });
  };

  const updateExperience = (id: string, patch: Partial<ExperienceItem>) => {
    onChange({
      ...cv,
      experience: cv.experience.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const moveExperience = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= cv.experience.length) return;
    const copy = [...cv.experience];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    onChange({ ...cv, experience: copy });
  };

  const removeExperience = (id: string) => {
    onChange({
      ...cv,
      experience: cv.experience.filter((item) => item.id !== id),
    });
  };

  const addEducation = () => {
    const next: EducationItem = {
      id: `edu-${Date.now()}`,
      institution: "",
      degree: "",
      location: "",
      year: "",
      details: "",
    };
    onChange({ ...cv, education: [...cv.education, next] });
  };

  const updateEducation = (id: string, patch: Partial<EducationItem>) => {
    onChange({
      ...cv,
      education: cv.education.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const removeEducation = (id: string) => {
    onChange({
      ...cv,
      education: cv.education.filter((item) => item.id !== id),
    });
  };

  const addProject = () => {
    const next: ProjectItem = {
      id: `proj-${Date.now()}`,
      name: "",
      subtitle: "",
      year: "",
      description: "",
    };
    onChange({ ...cv, projects: [...cv.projects, next] });
  };

  const updateProject = (id: string, patch: Partial<ProjectItem>) => {
    onChange({
      ...cv,
      projects: cv.projects.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const removeProject = (id: string) => {
    onChange({
      ...cv,
      projects: cv.projects.filter((item) => item.id !== id),
    });
  };

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (!cv.skills.includes(trimmed)) {
      onChange({ ...cv, skills: [...cv.skills, trimmed] });
    }
    setNewSkill("");
  };

  const handleAddLanguage = () => {
    const trimmed = newLanguage.trim();
    if (!trimmed) return;
    if (!cv.languages.includes(trimmed)) {
      onChange({ ...cv, languages: [...cv.languages, trimmed] });
    }
    setNewLanguage("");
  };

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors";
  const labelClass = "block text-xs font-medium text-slate-600 mb-1";

  return (
    <div className="flex flex-col">
      {/* Studio Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
        <div>
          <h2
            className="text-lg font-semibold text-slate-950 tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Resume Content
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Edit fields below or draft from raw career notes.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAiBuilder((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Draft CV with AI
          </button>
          <button
            type="button"
            onClick={() => onChange(SAMPLE_CV)}
            className="px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Sample
          </button>
          <button
            type="button"
            onClick={() => onChange(EMPTY_CV)}
            title="Clear all fields"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Inline AI Full CV Generator Drawer */}
      {showAiBuilder && (
        <div className="my-5 p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Generate Complete CV from Notes
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste your old resume, LinkedIn bio, or describe your experience in plain language.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAiBuilder(false)}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md"
              aria-label="Close AI builder"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <textarea
            rows={4}
            value={aiNotes}
            onChange={(e) => setAiNotes(e.target.value)}
            placeholder="e.g., I am Bilal Ahmed from Lahore with 4 years of experience as a Full-Stack Developer using React, Node.js, and PostgreSQL at Systems Ltd and a fintech startup..."
            className={inputClass}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Target Role (optional)</label>
              <input
                type="text"
                value={aiTargetRole}
                onChange={(e) => setAiTargetRole(e.target.value)}
                placeholder="e.g., Senior Frontend Engineer"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>CV Language</label>
              <select
                value={aiLanguage}
                onChange={(e) => setAiLanguage(e.target.value)}
                className={inputClass}
              >
                <option value="English">English</option>
                <option value="German">German</option>
                <option value="French">French</option>
                <option value="Spanish">Spanish</option>
                <option value="Arabic">Arabic</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAiBuilder(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBuildFullCV}
              disabled={isBuildingFull}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
            >
              {isBuildingFull ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Building CV...
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  Generate Structured CV
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 01. Personal Information */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("personal")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            01. Personal Details & Portrait
          </span>
          {openSection === "personal" ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSection === "personal" && (
          <div className="pb-6 space-y-4">
            {/* Photo Upload Row */}
            <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-3 min-w-0">
                {cv.personal.photoUrl ? (
                  <img
                    src={cv.personal.photoUrl}
                    alt="Profile preview"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-slate-200 text-slate-500 flex items-center justify-center shrink-0">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">Profile Photo</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    Optional portrait for photo-ready templates
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                >
                  Upload
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePersonal({ showPhoto: !cv.personal.showPhoto })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap ${
                    cv.personal.showPhoto
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {cv.personal.showPhoto ? "Shown" : "Hidden"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  value={cv.personal.fullName}
                  onChange={(e) => updatePersonal({ fullName: e.target.value })}
                  placeholder="Maya Alverez"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Target Job Title</label>
                <input
                  type="text"
                  value={cv.personal.jobTitle}
                  onChange={(e) => updatePersonal({ jobTitle: e.target.value })}
                  placeholder="Senior Product Engineer"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Email Address</label>
                <input
                  type="email"
                  value={cv.personal.email}
                  onChange={(e) => updatePersonal({ email: e.target.value })}
                  placeholder="name@domain.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Phone</label>
                <input
                  type="text"
                  value={cv.personal.phone}
                  onChange={(e) => updatePersonal({ phone: e.target.value })}
                  placeholder="+1 (415) 890-4218"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Location</label>
                <input
                  type="text"
                  value={cv.personal.location}
                  onChange={(e) => updatePersonal({ location: e.target.value })}
                  placeholder="City, Country"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Portfolio / Website</label>
                <input
                  type="text"
                  value={cv.personal.website}
                  onChange={(e) => updatePersonal({ website: e.target.value })}
                  placeholder="yourdomain.dev"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>LinkedIn Profile</label>
                <input
                  type="text"
                  value={cv.personal.linkedin}
                  onChange={(e) => updatePersonal({ linkedin: e.target.value })}
                  placeholder="linkedin.com/in/your-name"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 02. Professional Summary */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("summary")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            02. Professional Summary
          </span>
          {openSection === "summary" ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSection === "summary" && (
          <div className="pb-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                Keep it crisp: 2 to 4 sentences summarizing scope and outcomes.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePolishSummary("draft")}
                  disabled={isPolishingSummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                >
                  {isPolishingSummary ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5 text-blue-700" />
                  )}
                  Draft from Experience
                </button>
                <button
                  type="button"
                  onClick={() => handlePolishSummary("polish")}
                  disabled={isPolishingSummary || !cv.summary.trim()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 disabled:opacity-50 whitespace-nowrap"
                >
                  Polish Summary
                </button>
              </div>
            </div>
            <textarea
              rows={4}
              value={cv.summary}
              onChange={(e) => onChange({ ...cv, summary: e.target.value })}
              placeholder="Write a brief executive summary of your career focus and strongest results..."
              className={inputClass}
            />
          </div>
        )}
      </section>

      {/* 03. Work Experience */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("experience")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            03. Work Experience ({cv.experience.length})
          </span>
          {openSection === "experience" ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSection === "experience" && (
          <div className="pb-6 space-y-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">
                List your most recent roles first. Use AI Enhance to strengthen bullets.
              </p>
              <button
                type="button"
                onClick={addExperience}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </button>
            </div>

            {cv.experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="p-4 rounded-xl bg-white border border-slate-200 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    Role {idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEnhanceBullets(exp)}
                      disabled={enhancingExpId === exp.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap"
                    >
                      {enhancingExpId === exp.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Polishing...
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-3.5 h-3.5" />
                          AI Enhance Bullets
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveExperience(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveExperience(idx, 1)}
                      disabled={idx === cv.experience.length - 1}
                      className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExperience(exp.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      title="Remove role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Role / Job Title</label>
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) =>
                        updateExperience(exp.id, { role: e.target.value })
                      }
                      placeholder="Staff Frontend Engineer"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Company</label>
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) =>
                        updateExperience(exp.id, { company: e.target.value })
                      }
                      placeholder="Linearity Cloud"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Location</label>
                    <input
                      type="text"
                      value={exp.location}
                      onChange={(e) =>
                        updateExperience(exp.id, { location: e.target.value })
                      }
                      placeholder="San Francisco, CA"
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelClass}>Start Date</label>
                      <input
                        type="text"
                        value={exp.startDate}
                        onChange={(e) =>
                          updateExperience(exp.id, { startDate: e.target.value })
                        }
                        placeholder="2023"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>End Date</label>
                      <input
                        type="text"
                        value={exp.current ? "Present" : exp.endDate}
                        disabled={exp.current}
                        onChange={(e) =>
                          updateExperience(exp.id, { endDate: e.target.value })
                        }
                        placeholder="2025"
                        className={`${inputClass} disabled:bg-slate-50 disabled:text-slate-400`}
                      />
                    </div>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-600 select-none">
                  <input
                    type="checkbox"
                    checked={exp.current}
                    onChange={(e) =>
                      updateExperience(exp.id, {
                        current: e.target.checked,
                        endDate: e.target.checked ? "Present" : exp.endDate,
                      })
                    }
                    className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  I currently work in this role
                </label>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-600">
                      Key Achievements & Responsibilities
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateExperience(exp.id, { bullets: [...exp.bullets, ""] })
                      }
                      className="text-xs font-medium text-blue-700 hover:text-blue-800"
                    >
                      + Add Bullet
                    </button>
                  </div>
                  {exp.bullets.map((bullet, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-2">
                      <textarea
                        rows={2}
                        value={bullet}
                        onChange={(e) => {
                          const updated = [...exp.bullets];
                          updated[bIdx] = e.target.value;
                          updateExperience(exp.id, { bullets: updated });
                        }}
                        placeholder="Action verb + what you built + measurable result..."
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const updated = exp.bullets.filter((_, i) => i !== bIdx);
                          updateExperience(exp.id, {
                            bullets: updated.length ? updated : [""],
                          });
                        }}
                        className="p-2 text-slate-400 hover:text-red-600 mt-1"
                        title="Delete bullet"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 04. Education */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("education")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            04. Education ({cv.education.length})
          </span>
          {openSection === "education" ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSection === "education" && (
          <div className="pb-6 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addEducation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Education
              </button>
            </div>

            {cv.education.map((edu) => (
              <div
                key={edu.id}
                className="p-4 rounded-xl bg-white border border-slate-200 space-y-3"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeEducation(edu.id)}
                    className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Degree / Program</label>
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) =>
                        updateEducation(edu.id, { degree: e.target.value })
                      }
                      placeholder="B.S. in Computer Science"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Institution</label>
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) =>
                        updateEducation(edu.id, { institution: e.target.value })
                      }
                      placeholder="University Name"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Graduation Year</label>
                    <input
                      type="text"
                      value={edu.year}
                      onChange={(e) =>
                        updateEducation(edu.id, { year: e.target.value })
                      }
                      placeholder="2018"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Location</label>
                    <input
                      type="text"
                      value={edu.location}
                      onChange={(e) =>
                        updateEducation(edu.id, { location: e.target.value })
                      }
                      placeholder="Seattle, WA"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Honors / GPA / Focus (optional)</label>
                    <input
                      type="text"
                      value={edu.details}
                      onChange={(e) =>
                        updateEducation(edu.id, { details: e.target.value })
                      }
                      placeholder="Magna Cum Laude · Dean's List"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 05. Skills & Languages */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("skills")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            05. Skills & Languages ({cv.skills.length})
          </span>
          {openSection === "skills" ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSection === "skills" && (
          <div className="pb-6 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  Core Skills
                </label>
                <button
                  type="button"
                  onClick={handleSuggestSkills}
                  disabled={isSuggestingSkills}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap"
                >
                  {isSuggestingSkills ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  AI Suggest Skills
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add a skill (e.g., TypeScript) and press Enter"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Add
                </button>
              </div>

              {suggestedSkills.length > 0 && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <p className="text-[11px] font-medium text-slate-600">
                    Suggested for {cv.personal.jobTitle || "your profile"} (click to add):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedSkills.map((skill) => (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => {
                          if (!cv.skills.includes(skill)) {
                            onChange({ ...cv, skills: [...cv.skills, skill] });
                          }
                          setSuggestedSkills((prev) => prev.filter((s) => s !== skill));
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-blue-600 hover:text-blue-700"
                      >
                        <Plus className="w-3 h-3" />
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {cv.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200/80"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...cv,
                          skills: cv.skills.filter((s) => s !== skill),
                        })
                      }
                      className="text-slate-400 hover:text-red-600"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Languages
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLanguage}
                  onChange={(e) => setNewLanguage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddLanguage();
                    }
                  }}
                  placeholder="e.g., English (Native)"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={handleAddLanguage}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {cv.languages.map((lang) => (
                  <span
                    key={lang}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200/80"
                  >
                    {lang}
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...cv,
                          languages: cv.languages.filter((l) => l !== lang),
                        })
                      }
                      className="text-slate-400 hover:text-red-600"
                      aria-label={`Remove ${lang}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 06. Selected Projects */}
      <section>
        <button
          type="button"
          onClick={() => toggleSection("projects")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            06. Projects & Certifications ({cv.projects.length})
          </span>
          {openSection === "projects" ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSection === "projects" && (
          <div className="pb-6 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addProject}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Project
              </button>
            </div>

            {cv.projects.length === 0 && (
              <p className="text-xs text-slate-500 py-3">
                Add key projects, open-source work, or certifications to stand out.
              </p>
            )}

            {cv.projects.map((proj) => (
              <div
                key={proj.id}
                className="p-4 rounded-xl bg-white border border-slate-200 space-y-3"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeProject(proj.id)}
                    className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Project / Certificate Name</label>
                    <input
                      type="text"
                      value={proj.name}
                      onChange={(e) =>
                        updateProject(proj.id, { name: e.target.value })
                      }
                      placeholder="PrintCraft Open Schema"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Year</label>
                    <input
                      type="text"
                      value={proj.year}
                      onChange={(e) =>
                        updateProject(proj.id, { year: e.target.value })
                      }
                      placeholder="2025"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className={labelClass}>Subtitle / Link</label>
                    <input
                      type="text"
                      value={proj.subtitle}
                      onChange={(e) =>
                        updateProject(proj.id, { subtitle: e.target.value })
                      }
                      placeholder="Open-source A4 layout engine"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className={labelClass}>Description</label>
                    <textarea
                      rows={2}
                      value={proj.description}
                      onChange={(e) =>
                        updateProject(proj.id, { description: e.target.value })
                      }
                      placeholder="Summarize what you built and its impact..."
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
