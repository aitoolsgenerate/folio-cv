import { useState } from "react";
import { Check, Copy, FileText, Loader2, Printer } from "lucide-react";
import type { CVData } from "../types/cv";
import { generateCoverLetter } from "../lib/cvApi";

interface CoverLetterPanelProps {
  cv: CVData;
  letter: string;
  onLetterChange: (val: string) => void;
  targetCompany: string;
  onTargetCompanyChange: (val: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (val: string) => void;
  onError: (msg: string) => void;
  onPrintLetter: () => void;
  onExportLetterWord: () => void;
  isExportingWord?: boolean;
}

export function CoverLetterPanel({
  cv,
  letter,
  onLetterChange,
  targetCompany,
  onTargetCompanyChange,
  jobDescription,
  onJobDescriptionChange,
  onError,
  onPrintLetter,
  onExportLetterWord,
  isExportingWord,
}: CoverLetterPanelProps) {
  const [targetRole, setTargetRole] = useState(cv.personal.jobTitle || "");
  const [tone, setTone] = useState("Formal & Direct");
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    setIsLoading(true);
    try {
      const text = await generateCoverLetter({
        cv,
        targetRole: targetRole.trim() || cv.personal.jobTitle,
        targetCompany: targetCompany.trim(),
        jobDescription,
        tone,
      });
      onLetterChange(text);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to draft cover letter.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!letter.trim()) return;
    await navigator.clipboard.writeText(letter);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15";

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200">
        <h2
          className="text-lg font-semibold text-slate-950 tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          AI Cover Letter Studio
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Generates a concise, personalized cover letter grounded in your CV achievements.
        </p>
      </div>

      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Target Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Senior Product Engineer"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Target Company
            </label>
            <input
              type="text"
              value={targetCompany}
              onChange={(e) => onTargetCompanyChange(e.target.value)}
              placeholder="Linearity Cloud"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Tone
          </label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className={inputClass}
          >
            <option value="Formal & Direct">Formal & Direct</option>
            <option value="Warm & Collaborative">Warm & Collaborative</option>
            <option value="Concise Startup">Concise Startup</option>
            <option value="Academic & Formal">Academic & Formal</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Job Context (optional)
          </label>
          <textarea
            rows={3}
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            placeholder="Paste key role priorities or leave blank to draft from your CV alone..."
            className={inputClass}
          />
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={isLoading}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-60 transition-colors"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Drafting cover letter...
            </>
          ) : (
            <>
              <FileText className="w-4 h-4" />
              {letter ? "Regenerate Cover Letter" : "Draft Cover Letter"}
            </>
          )}
        </button>
      </div>

      {letter && (
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Editable Draft
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onExportLetterWord}
                disabled={isExportingWord}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <FileText className="w-3.5 h-3.5" />
                Export Word (.docx)
              </button>
              <button
                type="button"
                onClick={onPrintLetter}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
              >
                <Printer className="w-3.5 h-3.5" />
                Export PDF
              </button>
            </div>
          </div>

          <textarea
            rows={13}
            value={letter}
            onChange={(e) => onLetterChange(e.target.value)}
            className={`${inputClass} leading-relaxed`}
          />
        </div>
      )}
    </div>
  );
}
