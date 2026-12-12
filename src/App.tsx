import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  AccentColorId,
  CVData,
  StudioTab,
  TemplateId,
  TextDirection,
} from "./types/cv";
import {
  ACCENT_COLORS,
  EMPTY_BIODATA,
  SAMPLE_CV,
  TEMPLATE_OPTIONS,
} from "./data/sampleCV";
import { buildSafeFilename } from "./lib/cvJson";
import {
  downloadCoverLetterAsWord,
  downloadCVAsWord,
} from "./lib/cvWord";
import { CVPreviewSheet } from "./components/CVPreviewSheet";
import { EditorPanel } from "./components/EditorPanel";
import { JobTailorPanel } from "./components/JobTailorPanel";
import { ATSReviewPanel } from "./components/ATSReviewPanel";
import { CoverLetterPanel } from "./components/CoverLetterPanel";

const STORAGE_KEY_CV = "foliocv_data_v2";
const STORAGE_KEY_PREFS = "foliocv_prefs_v2";

function normalizeStoredCV(raw: Partial<CVData> | null): CVData {
  if (!raw || !raw.personal) return SAMPLE_CV;
  return {
    personal: { ...SAMPLE_CV.personal, ...raw.personal },
    summary: typeof raw.summary === "string" ? raw.summary : "",
    experience: Array.isArray(raw.experience) ? raw.experience : [],
    education: Array.isArray(raw.education) ? raw.education : [],
    skills: Array.isArray(raw.skills) ? raw.skills : [],
    languages: Array.isArray(raw.languages) ? raw.languages : [],
    hobbies: Array.isArray(raw.hobbies) ? raw.hobbies : SAMPLE_CV.hobbies ?? [],
    references: Array.isArray(raw.references) ? raw.references : [],
    biodata:
      raw.biodata && typeof raw.biodata === "object"
        ? { ...EMPTY_BIODATA, ...raw.biodata }
        : { ...EMPTY_BIODATA },
    certifications: Array.isArray(raw.certifications) ? raw.certifications : [],
    projects: Array.isArray(raw.projects) ? raw.projects : [],
    awards: Array.isArray(raw.awards) ? raw.awards : [],
    socialLinks: Array.isArray(raw.socialLinks) ? raw.socialLinks : [],
  };
}

const VALID_NEW_TEMPLATES: TemplateId[] = [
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

function migrateLegacyTemplate(raw?: string): TemplateId {
  if (raw && VALID_NEW_TEMPLATES.includes(raw as TemplateId)) {
    return raw as TemplateId;
  }
  const map: Record<string, TemplateId> = {
    classic: "simple-classic",
    sidebar: "emerald-split",
    executive: "navy-executive",
    creative: "obsidian-ember",
    swiss: "azure-corporate",
    academic: "monochrome-blob",
  };
  return (raw && map[raw]) || "emerald-split";
}

function loadInitialCV(): CVData {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY_CV) ||
      localStorage.getItem("foliocv_data_v1");
    if (raw) {
      return normalizeStoredCV(JSON.parse(raw) as Partial<CVData>);
    }
  } catch {
    // Ignore storage read errors
  }
  return SAMPLE_CV;
}

function loadInitialPrefs(): {
  template: TemplateId;
  accent: AccentColorId;
  direction: TextDirection;
} {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY_PREFS) ||
      localStorage.getItem("foliocv_prefs_v1");
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<{
        template: string;
        accent: string;
        direction: TextDirection;
      }>;
      const validAccent =
        parsed.accent && parsed.accent in ACCENT_COLORS
          ? (parsed.accent as AccentColorId)
          : "original";
      return {
        template: migrateLegacyTemplate(parsed.template),
        accent: validAccent,
        direction: parsed.direction === "rtl" ? "rtl" : "ltr",
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return { template: "emerald-split", accent: "original", direction: "ltr" };
}

export default function App() {
  const [cv, setCv] = useState<CVData>(loadInitialCV);
  const [prefs, setPrefs] = useState<{
    template: TemplateId;
    accent: AccentColorId;
    direction: TextDirection;
  }>(loadInitialPrefs);

  const [activeTab, setActiveTab] = useState<StudioTab>("editor");
  const [mobilePane, setMobilePane] = useState<"studio" | "preview">("studio");
  const [zoom, setZoom] = useState<number>(0.78);

  const [jobDescription, setJobDescription] = useState("");
  const [targetCompany, setTargetCompany] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [previewMode, setPreviewMode] = useState<"cv" | "letter">("cv");

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const [isExportingWord, setIsExportingWord] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CV, JSON.stringify(cv));
    } catch {
      // Ignore storage quota errors
    }
  }, [cv]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PREFS, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  useEffect(() => {
    if (activeTab === "cover-letter" && coverLetter.trim()) {
      setPreviewMode("letter");
    } else if (activeTab !== "cover-letter") {
      setPreviewMode("cv");
    }
  }, [activeTab, coverLetter]);

  const showNotice = (msg: string) => {
    setErrorBanner(null);
    setNoticeBanner(msg);
    setTimeout(() => {
      setNoticeBanner((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const triggerPrintWithTitle = () => {
    const previousTitle = document.title;
    const pdfBaseName = buildSafeFilename(cv.personal.fullName, "pdf").replace(
      /\.pdf$/i,
      ""
    );
    document.title =
      previewMode === "letter" ? `${pdfBaseName}-cover-letter` : pdfBaseName;

    const restoreTitle = () => {
      document.title = previousTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };
    window.addEventListener("afterprint", restoreTitle);

    try {
      window.print();
    } catch (err) {
      document.title = previousTitle;
      setErrorBanner(
        err instanceof Error
          ? `PDF export failed: ${err.message}`
          : "Could not open the browser print dialog."
      );
    }
  };

  const handleExportPDF = () => {
    triggerPrintWithTitle();
  };

  const handlePrintCoverLetter = () => {
    setPreviewMode("letter");
    setTimeout(() => triggerPrintWithTitle(), 60);
  };

  const handleExportWord = async () => {
    setIsExportingWord(true);
    try {
      const filename =
        previewMode === "letter" && coverLetter.trim()
          ? await downloadCoverLetterAsWord(cv, coverLetter, {
              accent: prefs.accent,
              direction: prefs.direction,
            })
          : await downloadCVAsWord(cv, {
              template: prefs.template,
              accent: prefs.accent,
              direction: prefs.direction,
            });
      showNotice(`Downloaded ${filename}`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Failed to export MS Word (.docx) file."
      );
    } finally {
      setIsExportingWord(false);
    }
  };

  const navTabs: Array<{ id: StudioTab; label: string }> = [
    { id: "editor", label: "Resume Editor" },
    { id: "tailor", label: "Job Tailor" },
    { id: "review", label: "ATS Review" },
    { id: "cover-letter", label: "Cover Letter" },
  ];

  return (
    <div className="print-shell min-h-screen flex flex-col bg-[#F4F5F7] text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab("editor")}
          className="text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          style={{ fontFamily: "var(--font-display)" }}
        >
          FolioCV
        </button>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Workspace sections"
          className="hidden md:flex items-center gap-7"
        >
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? "text-slate-950"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: MS Word & PDF exports */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportWord}
            disabled={isExportingWord}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {isExportingWord ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            Download Word
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileDown className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>
      </header>

      {/* Mobile Nav Switcher */}
      <div className="no-print md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1">
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setMobilePane("studio");
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === tab.id && mobilePane === "studio"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            setMobilePane((p) => (p === "studio" ? "preview" : "studio"))
          }
          className="px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 whitespace-nowrap shrink-0"
        >
          {mobilePane === "studio" ? "Preview A4" : "Back to Edit"}
        </button>
      </div>

      {/* Dismissible Error Banner */}
      {errorBanner && (
        <div className="no-print bg-red-50 border-b border-red-200 px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs font-medium text-red-900">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="p-1 text-red-500 hover:text-red-800 rounded"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Dismissible Success Notice Banner */}
      {noticeBanner && !errorBanner && (
        <div className="no-print bg-emerald-50 border-b border-emerald-200 px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{noticeBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeBanner(null)}
            className="p-1 text-emerald-600 hover:text-emerald-900 rounded"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split-Screen Studio */}
      <div className="print-grid flex-1 grid grid-cols-1 lg:grid-cols-[minmax(460px,46%)_1fr] min-h-0">
        {/* Left Pane: Editing & AI Tools */}
        <section
          className={`no-print bg-white border-r border-slate-200 lg:h-[calc(100vh-4rem)] lg:overflow-y-auto studio-scroll px-6 lg:px-8 py-6 ${
            mobilePane === "preview" ? "hidden lg:block" : "block"
          }`}
        >
          <div className="max-w-2xl mx-auto">
            {activeTab === "editor" && (
              <EditorPanel
                cv={cv}
                onChange={setCv}
                selectedTemplate={prefs.template}
                onSelectTemplate={(tpl) => {
                  setPrefs((p) => ({ ...p, template: tpl }));
                  setPreviewMode("cv");
                }}
                onTemplateRecommend={(tpl) => {
                  setPrefs((p) => ({ ...p, template: tpl }));
                  setPreviewMode("cv");
                }}
                onError={(msg) => setErrorBanner(msg)}
                onNotify={(msg) => showNotice(msg)}
              />
            )}
            {activeTab === "tailor" && (
              <JobTailorPanel
                cv={cv}
                onChange={setCv}
                onError={(msg) => setErrorBanner(msg)}
                jobDescription={jobDescription}
                onJobDescriptionChange={setJobDescription}
                targetCompany={targetCompany}
                onTargetCompanyChange={setTargetCompany}
              />
            )}
            {activeTab === "review" && (
              <ATSReviewPanel
                cv={cv}
                onError={(msg) => setErrorBanner(msg)}
                onJumpToEditor={() => setActiveTab("editor")}
              />
            )}
            {activeTab === "cover-letter" && (
              <CoverLetterPanel
                cv={cv}
                letter={coverLetter}
                onLetterChange={setCoverLetter}
                targetCompany={targetCompany}
                onTargetCompanyChange={setTargetCompany}
                jobDescription={jobDescription}
                onJobDescriptionChange={setJobDescription}
                onError={(msg) => setErrorBanner(msg)}
                onPrintLetter={handlePrintCoverLetter}
                onExportLetterWord={handleExportWord}
                isExportingWord={isExportingWord}
              />
            )}
          </div>
        </section>

        {/* Right Pane: Studio Preview Toolbar + Live A4 Sheet */}
        <section
          className={`print-section flex flex-col lg:h-[calc(100vh-4rem)] bg-[#EEF0F4] ${
            mobilePane === "studio" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Preview Workspace Toolbar */}
          <div className="no-print bg-white/90 backdrop-blur border-b border-slate-200 px-4 lg:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {/* Template Switcher — Wrapped so all 8 Simple + Designer options stay visible */}
            <div className="flex flex-wrap items-center gap-1.5 max-w-full">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {TEMPLATE_OPTIONS.map((tpl) => {
                  const selected = prefs.template === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      title={tpl.subtitle}
                      onClick={() => {
                        setPrefs((p) => ({ ...p, template: tpl.id }));
                        setPreviewMode("cv");
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        selected
                          ? "bg-white text-slate-950 shadow-sm ring-1 ring-slate-200"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span
                        className="inline-flex w-3 h-3 rounded-[2px] overflow-hidden border border-slate-300 shrink-0"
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
                      {tpl.label}
                    </button>
                  );
                })}
              </div>

              {/* Cover Letter vs CV Switch when letter exists */}
              {coverLetter.trim() && (
                <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("cv")}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                      previewMode === "cv"
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    CV
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("letter")}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                      previewMode === "letter"
                        ? "bg-white text-slate-950 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    Letter
                  </button>
                </div>
              )}
            </div>

            {/* Accent Swatches + Direction + Zoom */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Color theme"
              >
                <span className="text-[11px] font-semibold text-slate-500 me-0.5">
                  Color:
                </span>
                {(Object.keys(ACCENT_COLORS) as AccentColorId[]).map((colorId) => {
                  const swatch = ACCENT_COLORS[colorId];
                  const active = prefs.accent === colorId;
                  return (
                    <button
                      key={colorId}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, accent: colorId }))}
                      title={swatch.label}
                      aria-label={swatch.label}
                      className={`w-4 h-4 rounded-full border transition-transform ${
                        colorId === "white"
                          ? "border-slate-400"
                          : "border-black/15"
                      } ${
                        active
                          ? "ring-2 ring-offset-2 ring-slate-900 scale-110"
                          : "hover:scale-110"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>

              <div className="h-4 w-px bg-slate-200 hidden sm:block" />

              {/* LTR / RTL Urdu toggle */}
              <button
                type="button"
                onClick={() =>
                  setPrefs((p) => ({
                    ...p,
                    direction: p.direction === "ltr" ? "rtl" : "ltr",
                  }))
                }
                title="Toggle Left-to-Right (English) or Right-to-Left (Urdu)"
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap"
              >
                {prefs.direction === "ltr" ? "LTR" : "RTL اردو"}
              </button>

              <div className="hidden sm:flex items-center gap-1 text-xs text-slate-600 tabular-nums">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.max(0.55, +(z - 0.08).toFixed(2)))
                  }
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center font-medium">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.min(1.05, +(z + 0.08).toFixed(2)))
                  }
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Live A4 Canvas Viewport */}
          <div className="print-only-container flex-1 overflow-auto studio-scroll p-6 lg:p-10 flex justify-center items-start">
            <div
              className="cv-zoom-wrapper transition-transform duration-150 ease-out"
              style={
                {
                  "--cv-zoom": zoom,
                  "--cv-zoom-offset": `-${Math.round((1 - zoom) * 1123)}px`,
                } as React.CSSProperties
              }
            >
              {previewMode === "letter" && coverLetter.trim() ? (
                <div
                  dir={prefs.direction}
                  className="cv-sheet-page cv-sheet-cover-letter urdu-friendly relative bg-white text-slate-900 w-[210mm] min-h-[297mm] px-[20mm] py-[18mm] shadow-[0_20px_50px_rgba(15,23,42,0.12)] border border-slate-200/80 flex flex-col gap-6 overflow-hidden"
                >
                  {/* Top-left & Bottom-right Diagonal Navy Corner Accents (Screenshot 58) */}
                  <div
                    className="absolute top-0 start-0 w-44 h-44 pointer-events-none"
                    style={{
                      backgroundColor:
                        prefs.accent === "white"
                          ? "#E2E8F0"
                          : prefs.accent === "original"
                            ? "#0B2256"
                            : ACCENT_COLORS[prefs.accent].hex,
                      clipPath:
                        prefs.direction === "rtl"
                          ? "polygon(0 0, 100% 0, 100% 100%)"
                          : "polygon(0 0, 100% 0, 0 100%)",
                    }}
                  />
                  <div
                    className="absolute bottom-0 end-0 w-44 h-44 pointer-events-none"
                    style={{
                      backgroundColor:
                        prefs.accent === "white"
                          ? "#E2E8F0"
                          : prefs.accent === "original"
                            ? "#0B2256"
                            : ACCENT_COLORS[prefs.accent].hex,
                      clipPath:
                        prefs.direction === "rtl"
                          ? "polygon(0 0, 100% 100%, 0 100%)"
                          : "polygon(100% 0, 100% 100%, 0 100%)",
                    }}
                  />

                  <header className="relative z-10 flex items-center gap-7 pt-2">
                    {cv.personal.showPhoto && cv.personal.photoUrl && (
                      <div className="w-28 h-34 bg-white p-1 border border-slate-300 shadow-lg shrink-0">
                        <img
                          src={cv.personal.photoUrl}
                          alt={cv.personal.fullName || "Candidate portrait"}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 text-center">
                      <h1
                        className="text-[30px] font-bold uppercase tracking-wide pb-2 border-b-2"
                        style={{
                          fontFamily: "var(--font-serif-editorial)",
                          color:
                            prefs.accent === "white"
                              ? "#0F172A"
                              : prefs.accent === "original"
                                ? "#0B2256"
                                : ACCENT_COLORS[prefs.accent].hex,
                          borderColor:
                            prefs.accent === "white"
                              ? "#CBD5E1"
                              : prefs.accent === "original"
                                ? "#0B2256"
                                : ACCENT_COLORS[prefs.accent].hex,
                        }}
                      >
                        {cv.personal.fullName || "Your Full Name"}
                      </h1>
                      <p
                        className="text-xs font-bold mt-2 tracking-wide"
                        style={{
                          color:
                            prefs.accent === "white"
                              ? "#334155"
                              : prefs.accent === "original"
                                ? "#0B2256"
                                : ACCENT_COLORS[prefs.accent].hex,
                        }}
                      >
                        {cv.personal.jobTitle || "Candidate"}
                      </p>
                    </div>
                  </header>

                  <div className="relative z-10 flex-1 text-[12.5px] leading-[1.8] text-slate-800 whitespace-pre-wrap pt-2">
                    {coverLetter}
                  </div>

                  <footer className="relative z-10 pt-4 space-y-1.5 text-[11px] text-slate-700">
                    {cv.personal.phone && (
                      <p className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-[#0B2256]" />
                        <span>{cv.personal.phone}</span>
                      </p>
                    )}
                    {cv.personal.email && (
                      <p className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-[#0B2256]" />
                        <span>{cv.personal.email}</span>
                      </p>
                    )}
                    {cv.personal.location && (
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#0B2256]" />
                        <span>{cv.personal.location}</span>
                      </p>
                    )}
                  </footer>
                </div>
              ) : (
                <CVPreviewSheet
                  cv={cv}
                  template={prefs.template}
                  accent={prefs.accent}
                  direction={prefs.direction}
                />
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
