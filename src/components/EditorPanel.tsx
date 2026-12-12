import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type {
  AwardItem,
  BiodataInfo,
  CVData,
  CertificationItem,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  ReferenceItem,
  RolePresetId,
  SocialLinkItem,
  TemplateId,
} from "../types/cv";
import {
  EMPTY_BIODATA,
  EMPTY_CV,
  ROLE_PRESETS,
  TEMPLATE_OPTIONS,
} from "../data/sampleCV";
import {
  enhanceExperienceBullets,
  generateFullCV,
  polishSummary,
  suggestSkills,
} from "../lib/cvApi";

interface EditorPanelProps {
  cv: CVData;
  onChange: (next: CVData) => void;
  selectedTemplate?: TemplateId;
  onSelectTemplate?: (tpl: TemplateId) => void;
  onTemplateRecommend?: (tpl: TemplateId) => void;
  onError: (msg: string) => void;
  onNotify?: (msg: string) => void;
}

type SectionKey =
  | "personal"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "certifications"
  | "projects"
  | "awards"
  | "references"
  | "biodata";

export function EditorPanel({
  cv,
  onChange,
  selectedTemplate,
  onSelectTemplate,
  onTemplateRecommend,
  onError,
  onNotify,
}: EditorPanelProps) {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    personal: true,
    summary: true,
    experience: false,
    education: false,
    skills: false,
    certifications: false,
    projects: false,
    awards: false,
    references: false,
    biodata: false,
  });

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
  const [newHobby, setNewHobby] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<string>("");

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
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
    if (file.size > 10 * 1024 * 1024) {
      onError("Please choose an image smaller than 10 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (typeof rawDataUrl !== "string") return;

      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 560;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, targetW, targetH);
            const isPng = file.type === "image/png";
            const compressed = isPng
              ? canvas.toDataURL("image/png")
              : canvas.toDataURL("image/jpeg", 0.88);
            updatePersonal({ photoUrl: compressed, showPhoto: true });
            onNotify?.("Profile photo uploaded and saved.");
            return;
          }
        } catch {
          // Fallback to raw data URL below
        }
        updatePersonal({ photoUrl: rawDataUrl, showPhoto: true });
        onNotify?.("Profile photo uploaded and saved.");
      };
      img.onerror = () => {
        updatePersonal({ photoUrl: rawDataUrl, showPhoto: true });
        onNotify?.("Profile photo uploaded and saved.");
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      onError("Could not read the selected image file.");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    setIsCameraOpen(true);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Live webcam preview is not supported in this browser. Use the Device Camera / Upload button below."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
    } catch {
      setCameraError(
        "Camera permission is unavailable or blocked. Use the Device Camera / Choose Image button below."
      );
    }
  };

  const handleCloseCamera = () => {
    stopCameraStream();
    setIsCameraOpen(false);
    setCameraError(null);
  };

  const handleCaptureCameraPhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("Camera feed is not ready yet.");
      return;
    }
    const size = Math.min(video.videoWidth, video.videoHeight);
    const sx = Math.floor((video.videoWidth - size) / 2);
    const sy = Math.floor((video.videoHeight - size) / 2);
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 560;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Mirror horizontally to match natural selfie preview
    ctx.translate(560, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, size, size, 0, 0, 560, 560);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    updatePersonal({ photoUrl: dataUrl, showPhoto: true });
    handleCloseCamera();
    onNotify?.("Photo captured and saved to your CV.");
  };

  const handleSavePhoto = async () => {
    if (!cv.personal.photoUrl) return;
    try {
      const slug = (cv.personal.fullName || "profile")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const res = await fetch(cv.personal.photoUrl);
      const blob = await res.blob();
      const ext = blob.type.includes("png") ? "png" : "jpg";
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${slug || "profile"}-photo.${ext}`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify?.("Profile picture downloaded to your device.");
    } catch {
      onError("Could not save the profile photo file.");
    }
  };

  const handlePresetChange = (presetId: string) => {
    setSelectedPreset(presetId);
    const preset = ROLE_PRESETS.find((p) => p.id === (presetId as RolePresetId));
    if (!preset) return;
    onChange(preset.data);
    if (onTemplateRecommend) {
      onTemplateRecommend(preset.recommendedTemplate);
    }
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

  // Social Links CRUD
  const addSocialLink = () => {
    const next: SocialLinkItem = {
      id: `soc-${Date.now()}`,
      platform: "",
      url: "",
    };
    onChange({ ...cv, socialLinks: [...(cv.socialLinks ?? []), next] });
  };

  const updateSocialLink = (id: string, patch: Partial<SocialLinkItem>) => {
    onChange({
      ...cv,
      socialLinks: (cv.socialLinks ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const removeSocialLink = (id: string) => {
    onChange({
      ...cv,
      socialLinks: (cv.socialLinks ?? []).filter((item) => item.id !== id),
    });
  };

  // Experience CRUD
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

  // Education CRUD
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

  // Certifications CRUD
  const addCertification = () => {
    const next: CertificationItem = {
      id: `cert-${Date.now()}`,
      name: "",
      issuer: "",
      year: "",
      credentialId: "",
    };
    onChange({ ...cv, certifications: [...(cv.certifications ?? []), next] });
  };

  const updateCertification = (id: string, patch: Partial<CertificationItem>) => {
    onChange({
      ...cv,
      certifications: (cv.certifications ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const removeCertification = (id: string) => {
    onChange({
      ...cv,
      certifications: (cv.certifications ?? []).filter((item) => item.id !== id),
    });
  };

  // Projects CRUD
  const addProject = () => {
    const next: ProjectItem = {
      id: `proj-${Date.now()}`,
      name: "",
      subtitle: "",
      year: "",
      link: "",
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

  // Awards CRUD
  const addAward = () => {
    const next: AwardItem = {
      id: `award-${Date.now()}`,
      title: "",
      issuer: "",
      year: "",
      description: "",
    };
    onChange({ ...cv, awards: [...(cv.awards ?? []), next] });
  };

  const updateAward = (id: string, patch: Partial<AwardItem>) => {
    onChange({
      ...cv,
      awards: (cv.awards ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const removeAward = (id: string) => {
    onChange({
      ...cv,
      awards: (cv.awards ?? []).filter((item) => item.id !== id),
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

  const handleAddHobby = () => {
    const trimmed = newHobby.trim();
    if (!trimmed) return;
    const currentHobbies = cv.hobbies ?? [];
    if (!currentHobbies.includes(trimmed)) {
      onChange({ ...cv, hobbies: [...currentHobbies, trimmed] });
    }
    setNewHobby("");
  };

  const addReference = () => {
    const next: ReferenceItem = {
      id: `ref-${Date.now()}`,
      name: "",
      title: "",
      contact: "",
    };
    onChange({ ...cv, references: [...(cv.references ?? []), next] });
  };

  const updateReference = (id: string, patch: Partial<ReferenceItem>) => {
    onChange({
      ...cv,
      references: (cv.references ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const removeReference = (id: string) => {
    onChange({
      ...cv,
      references: (cv.references ?? []).filter((item) => item.id !== id),
    });
  };

  const updateBiodata = (patch: Partial<BiodataInfo>) => {
    onChange({
      ...cv,
      biodata: { ...(cv.biodata ?? EMPTY_BIODATA), ...patch },
    });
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
            Fill out your details, pick a role sample, or draft with AI.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAiBuilder((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Draft CV with AI
          </button>
          <select
            aria-label="Load role example"
            value={selectedPreset}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="px-2.5 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 focus:outline-none focus:border-blue-600"
          >
            <option value="">Role Examples...</option>
            {ROLE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              onChange(EMPTY_CV);
              setSelectedPreset("");
            }}
            title="Clear all form fields"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Form
          </button>
        </div>
      </div>

      {/* CV Design Selector (Simple Clean + 7 Designer Templates) */}
      {onSelectTemplate && (
        <div className="py-4 border-b border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              CV Style (Simple or Designer)
            </span>
            <span className="text-[11px] text-slate-500">
              Matches live preview, PDF &amp; MS Word
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TEMPLATE_OPTIONS.map((tpl) => {
              const active = selectedTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl.id)}
                  title={tpl.subtitle}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-all ${
                    active
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="inline-flex w-4 h-4 rounded-sm overflow-hidden border border-slate-300/80 shrink-0"
                    aria-hidden="true"
                  >
                    <span
                      className="w-1/2 h-full"
                      style={{ backgroundColor: tpl.swatches[0] }}
                    />
                    <span
                      className="w-1/2 h-full"
                      style={{ backgroundColor: tpl.swatches[1] }}
                    />
                  </span>
                  <span className="text-[11.5px] font-semibold truncate">
                    {tpl.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Inline AI Full CV Generator Drawer */}
      {showAiBuilder && (
        <div className="my-5 p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Generate Complete CV from Notes
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste your old resume, LinkedIn bio, or describe your background in English or Urdu.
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
            placeholder="e.g., I am Bilal Ahmed from Lahore with 4 years of experience as a Full-Stack Developer using React, Node.js, and PostgreSQL..."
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
                <option value="Urdu">Urdu (اردو)</option>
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
            01. Personal Details & Social Links
          </span>
          {openSections.personal ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.personal && (
          <div className="pb-6 space-y-4">
            {/* Photo Upload Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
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
                  <p className="text-xs font-semibold text-slate-900">
                    Profile Photo
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    Auto-saved in CV, PDF &amp; MS Word
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <input
                  ref={cameraFallbackInputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={(e) => {
                    handlePhotoUpload(e);
                    handleCloseCamera();
                  }}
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
                  onClick={handleOpenCamera}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Take Pic
                </button>
                {cv.personal.photoUrl && (
                  <>
                    <button
                      type="button"
                      onClick={handleSavePhoto}
                      title="Save profile picture to your device"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-blue-50 border border-blue-200 text-blue-800 hover:bg-blue-100 whitespace-nowrap"
                    >
                      <Download className="w-3 h-3" />
                      Save Pic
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
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonal({ photoUrl: "", showPhoto: false })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                      title="Remove photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Live Camera Capture Box */}
            {isCameraOpen && (
              <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    Take Profile Photo
                  </span>
                  <button
                    type="button"
                    onClick={handleCloseCamera}
                    className="p-1 text-slate-300 hover:text-white rounded"
                    aria-label="Close camera"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {cameraError ? (
                  <p className="text-xs text-amber-300 leading-relaxed">
                    {cameraError}
                  </p>
                ) : (
                  <div className="relative mx-auto w-56 h-56 rounded-xl overflow-hidden bg-slate-800 border border-slate-700">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => cameraFallbackInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700"
                  >
                    Device Camera / File
                  </button>
                  {!cameraError && (
                    <button
                      type="button"
                      onClick={handleCaptureCameraPhoto}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-500"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Capture &amp; Save Pic
                    </button>
                  )}
                </div>
              </div>
            )}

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
                <label className={labelClass}>Professional Job Title</label>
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
                <label className={labelClass}>Phone Number</label>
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
                <label className={labelClass}>Portfolio Website</label>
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

            {/* Additional Social Media Links */}
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600">
                  Social Media & Other Links (GitHub, Behance, X, etc.)
                </label>
                <button
                  type="button"
                  onClick={addSocialLink}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Link
                </button>
              </div>
              {(cv.socialLinks ?? []).map((soc) => (
                <div key={soc.id} className="grid grid-cols-[120px_1fr_auto] gap-2">
                  <input
                    type="text"
                    value={soc.platform}
                    onChange={(e) =>
                      updateSocialLink(soc.id, { platform: e.target.value })
                    }
                    placeholder="GitHub"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    value={soc.url}
                    onChange={(e) =>
                      updateSocialLink(soc.id, { url: e.target.value })
                    }
                    placeholder="github.com/username"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => removeSocialLink(soc.id)}
                    className="p-2 text-slate-400 hover:text-red-600"
                    title="Remove link"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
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
          {openSections.summary ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.summary && (
          <div className="pb-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">
                2 to 4 crisp sentences summarizing your expertise and key results.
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
          {openSections.experience ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.experience && (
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
          {openSections.education ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.education && (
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
                    <label className={labelClass}>
                      Honors / GPA / Focus (optional)
                    </label>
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
            05. Skills, Languages &amp; Hobbies ({cv.skills.length})
          </span>
          {openSections.skills ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.skills && (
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
                          setSuggestedSkills((prev) =>
                            prev.filter((s) => s !== skill)
                          );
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
                  placeholder="e.g., English (Native), Urdu (Fluent)"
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
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Hobbies &amp; Interests
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newHobby}
                  onChange={(e) => setNewHobby(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddHobby();
                    }
                  }}
                  placeholder="e.g., Reading Books, Photography, Cricket"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={handleAddHobby}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(cv.hobbies ?? []).map((hobby) => (
                  <span
                    key={hobby}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200/80"
                  >
                    {hobby}
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...cv,
                          hobbies: (cv.hobbies ?? []).filter((h) => h !== hobby),
                        })
                      }
                      className="text-slate-400 hover:text-red-600"
                      aria-label={`Remove ${hobby}`}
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

      {/* 06. Certifications */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("certifications")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            06. Certifications ({(cv.certifications ?? []).length})
          </span>
          {openSections.certifications ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.certifications && (
          <div className="pb-6 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addCertification}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Certification
              </button>
            </div>

            {(cv.certifications ?? []).length === 0 && (
              <p className="text-xs text-slate-500 py-2">
                Add industry licenses, technical certificates, or completed courses.
              </p>
            )}

            {(cv.certifications ?? []).map((cert) => (
              <div
                key={cert.id}
                className="p-4 rounded-xl bg-white border border-slate-200 space-y-3"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeCertification(cert.id)}
                    className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Certification Title</label>
                    <input
                      type="text"
                      value={cert.name}
                      onChange={(e) =>
                        updateCertification(cert.id, { name: e.target.value })
                      }
                      placeholder="AWS Certified Solutions Architect"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Issuing Organization</label>
                    <input
                      type="text"
                      value={cert.issuer}
                      onChange={(e) =>
                        updateCertification(cert.id, { issuer: e.target.value })
                      }
                      placeholder="Amazon Web Services"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Year</label>
                    <input
                      type="text"
                      value={cert.year}
                      onChange={(e) =>
                        updateCertification(cert.id, { year: e.target.value })
                      }
                      placeholder="2024"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Credential ID (optional)</label>
                    <input
                      type="text"
                      value={cert.credentialId}
                      onChange={(e) =>
                        updateCertification(cert.id, {
                          credentialId: e.target.value,
                        })
                      }
                      placeholder="AWS-ASA-84920"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 07. Projects */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("projects")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            07. Projects ({cv.projects.length})
          </span>
          {openSections.projects ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.projects && (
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
              <p className="text-xs text-slate-500 py-2">
                Add key projects, open-source work, or capstone assignments.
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
                    <label className={labelClass}>Project Name</label>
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
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Subtitle / Role</label>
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
                  <div>
                    <label className={labelClass}>URL / Link (optional)</label>
                    <input
                      type="text"
                      value={proj.link ?? ""}
                      onChange={(e) =>
                        updateProject(proj.id, { link: e.target.value })
                      }
                      placeholder="github.com/..."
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

      {/* 08. Awards & Honors */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("awards")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            08. Awards &amp; Honors ({(cv.awards ?? []).length})
          </span>
          {openSections.awards ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.awards && (
          <div className="pb-6 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addAward}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Award
              </button>
            </div>

            {(cv.awards ?? []).length === 0 && (
              <p className="text-xs text-slate-500 py-2">
                Add scholarships, hackathon wins, or company recognition awards.
              </p>
            )}

            {(cv.awards ?? []).map((award) => (
              <div
                key={award.id}
                className="p-4 rounded-xl bg-white border border-slate-200 space-y-3"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeAward(award.id)}
                    className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Award Title</label>
                    <input
                      type="text"
                      value={award.title}
                      onChange={(e) =>
                        updateAward(award.id, { title: e.target.value })
                      }
                      placeholder="Engineering Excellence Award"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Year</label>
                    <input
                      type="text"
                      value={award.year}
                      onChange={(e) =>
                        updateAward(award.id, { year: e.target.value })
                      }
                      placeholder="2024"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className={labelClass}>Issuer / Organization</label>
                    <input
                      type="text"
                      value={award.issuer}
                      onChange={(e) =>
                        updateAward(award.id, { issuer: e.target.value })
                      }
                      placeholder="Linearity Cloud"
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className={labelClass}>Description (optional)</label>
                    <textarea
                      rows={2}
                      value={award.description}
                      onChange={(e) =>
                        updateAward(award.id, { description: e.target.value })
                      }
                      placeholder="Brief context about the achievement..."
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 09. References */}
      <section className="border-b border-slate-200">
        <button
          type="button"
          onClick={() => toggleSection("references")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            09. References ({(cv.references ?? []).length})
          </span>
          {openSections.references ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.references && (
          <div className="pb-6 space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addReference}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Reference
              </button>
            </div>

            {(cv.references ?? []).length === 0 && (
              <p className="text-xs text-slate-500 py-2">
                Add professional or academic references (shown in Simple Clean, Navy Sidebar, Black &amp; Orange, and Blue Corporate templates).
              </p>
            )}

            {(cv.references ?? []).map((ref) => (
              <div
                key={ref.id}
                className="p-4 rounded-xl bg-white border border-slate-200 space-y-3"
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeReference(ref.id)}
                    className="text-xs text-slate-400 hover:text-red-600 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Reference Name</label>
                    <input
                      type="text"
                      value={ref.name}
                      onChange={(e) =>
                        updateReference(ref.id, { name: e.target.value })
                      }
                      placeholder="Alex Robert"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Title &amp; Company</label>
                    <input
                      type="text"
                      value={ref.title}
                      onChange={(e) =>
                        updateReference(ref.id, { title: e.target.value })
                      }
                      placeholder="Engineering Manager, Tech Co."
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Contact Phone / Email</label>
                    <input
                      type="text"
                      value={ref.contact}
                      onChange={(e) =>
                        updateReference(ref.id, { contact: e.target.value })
                      }
                      placeholder="+92 300 1234567 · email@company.com"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 10. Biodata & Family Details */}
      <section>
        <button
          type="button"
          onClick={() => toggleSection("biodata")}
          className="w-full py-4 flex items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-slate-900">
            10. Biodata &amp; Family Details
          </span>
          {openSections.biodata ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {openSections.biodata && (
          <div className="pb-6 space-y-4">
            <p className="text-xs text-slate-500">
              Used in Royal Biodata and Gold &amp; Slate Biodata templates.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Date of Birth</label>
                <input
                  type="text"
                  value={cv.biodata?.dob ?? ""}
                  onChange={(e) => updateBiodata({ dob: e.target.value })}
                  placeholder="15-01-1996"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Gender</label>
                <input
                  type="text"
                  value={cv.biodata?.gender ?? ""}
                  onChange={(e) => updateBiodata({ gender: e.target.value })}
                  placeholder="Male / Female"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Marital Status</label>
                <input
                  type="text"
                  value={cv.biodata?.maritalStatus ?? ""}
                  onChange={(e) =>
                    updateBiodata({ maritalStatus: e.target.value })
                  }
                  placeholder="Single"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Religion</label>
                <input
                  type="text"
                  value={cv.biodata?.religion ?? ""}
                  onChange={(e) => updateBiodata({ religion: e.target.value })}
                  placeholder="Islam / ..."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Caste / Community</label>
                <input
                  type="text"
                  value={cv.biodata?.caste ?? ""}
                  onChange={(e) => updateBiodata({ caste: e.target.value })}
                  placeholder="Optional"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Height</label>
                <input
                  type="text"
                  value={cv.biodata?.height ?? ""}
                  onChange={(e) => updateBiodata({ height: e.target.value })}
                  placeholder="5 ft 10 in"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Complexion</label>
                <input
                  type="text"
                  value={cv.biodata?.complexion ?? ""}
                  onChange={(e) =>
                    updateBiodata({ complexion: e.target.value })
                  }
                  placeholder="Fair"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Blood Group</label>
                <input
                  type="text"
                  value={cv.biodata?.bloodGroup ?? ""}
                  onChange={(e) =>
                    updateBiodata({ bloodGroup: e.target.value })
                  }
                  placeholder="O+"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Father&apos;s Name</label>
                <input
                  type="text"
                  value={cv.biodata?.fatherName ?? ""}
                  onChange={(e) =>
                    updateBiodata({ fatherName: e.target.value })
                  }
                  placeholder="Father's full name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Father&apos;s Occupation</label>
                <input
                  type="text"
                  value={cv.biodata?.fatherJob ?? ""}
                  onChange={(e) => updateBiodata({ fatherJob: e.target.value })}
                  placeholder="Engineer / Business"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Mother&apos;s Name</label>
                <input
                  type="text"
                  value={cv.biodata?.motherName ?? ""}
                  onChange={(e) =>
                    updateBiodata({ motherName: e.target.value })
                  }
                  placeholder="Mother's full name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Mother&apos;s Occupation</label>
                <input
                  type="text"
                  value={cv.biodata?.motherJob ?? ""}
                  onChange={(e) => updateBiodata({ motherJob: e.target.value })}
                  placeholder="Teacher / Homemaker"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Siblings</label>
                <input
                  type="text"
                  value={cv.biodata?.siblings ?? ""}
                  onChange={(e) => updateBiodata({ siblings: e.target.value })}
                  placeholder="2 Brothers, 1 Sister"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Yearly Income (optional)</label>
                <input
                  type="text"
                  value={cv.biodata?.annualIncome ?? ""}
                  onChange={(e) =>
                    updateBiodata({ annualIncome: e.target.value })
                  }
                  placeholder="$75,000"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
