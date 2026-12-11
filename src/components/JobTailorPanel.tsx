import { useState } from "react";
import { Check, Loader2, Plus, Target, Wand2 } from "lucide-react";
import type { CVData, JobTailorResult } from "../types/cv";
import { tailorCVToJob } from "../lib/cvApi";

interface JobTailorPanelProps {
  cv: CVData;
  onChange: (next: CVData) => void;
  onError: (msg: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (val: string) => void;
  targetCompany: string;
  onTargetCompanyChange: (val: string) => void;
}

export function JobTailorPanel({
  cv,
  onChange,
  onError,
  jobDescription,
  onJobDescriptionChange,
  targetCompany,
  onTargetCompanyChange,
}: JobTailorPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<JobTailorResult | null>(null);
  const [appliedSummary, setAppliedSummary] = useState(false);
  const [appliedExpIds, setAppliedExpIds] = useState<string[]>([]);

  const handleTailor = async () => {
    if (!jobDescription.trim()) {
      onError("Paste a job description first to tailor your CV.");
      return;
    }
    setIsLoading(true);
    setAppliedSummary(false);
    setAppliedExpIds([]);
    try {
      const data = await tailorCVToJob({
        cv,
        jobDescription,
        targetCompany: targetCompany.trim() || undefined,
      });
      setResult(data);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to tailor CV.");
    } finally {
      setIsLoading(false);
    }
  };

  const addSkill = (kw: string) => {
    if (cv.skills.includes(kw)) return;
    onChange({ ...cv, skills: [...cv.skills, kw] });
  };

  const applySummary = () => {
    if (!result?.tailoredSummary) return;
    onChange({ ...cv, summary: result.tailoredSummary });
    setAppliedSummary(true);
  };

  const applyExperienceUpgrade = (id: string, bullets: string[]) => {
    onChange({
      ...cv,
      experience: cv.experience.map((exp) =>
        exp.id === id ? { ...exp, bullets } : exp
      ),
    });
    setAppliedExpIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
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
          Tailor CV to Job Description
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Paste the target role description to align your keywords, summary, and experience bullets.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Target Company (optional)
          </label>
          <input
            type="text"
            value={targetCompany}
            onChange={(e) => onTargetCompanyChange(e.target.value)}
            placeholder="e.g., Stripe, Vercel, Systems Limited"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Job Description
          </label>
          <textarea
            rows={7}
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            placeholder="Paste the full job requirements, responsibilities, and preferred qualifications here..."
            className={inputClass}
          />
        </div>

        <button
          type="button"
          onClick={handleTailor}
          disabled={isLoading}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-60 transition-colors"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing alignment & drafting upgrades...
            </>
          ) : (
            <>
              <Target className="w-4 h-4" />
              Tailor My CV
            </>
          )}
        </button>
      </div>

      {result && (
        <div className="space-y-6 pt-4 border-t border-slate-200">
          {/* Alignment Note */}
          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Alignment Assessment
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {result.alignmentNote}
            </p>
          </section>

          {/* Missing Keywords */}
          {result.missingKeywords.length > 0 && (
            <section className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recommended Keywords
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const merged = Array.from(
                      new Set([...cv.skills, ...result.missingKeywords])
                    );
                    onChange({ ...cv, skills: merged });
                  }}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                >
                  + Add All
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {result.missingKeywords.map((kw) => {
                  const exists = cv.skills.includes(kw);
                  return (
                    <button
                      key={kw}
                      type="button"
                      disabled={exists}
                      onClick={() => addSkill(kw)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                        exists
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-white text-slate-700 border-slate-200 hover:border-blue-600 hover:text-blue-700"
                      }`}
                    >
                      {exists ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Plus className="w-3 h-3" />
                      )}
                      {kw}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Tailored Summary */}
          {result.tailoredSummary && (
            <section className="pt-4 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Tailored Professional Summary
                </h3>
                <button
                  type="button"
                  onClick={applySummary}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    appliedSummary
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  {appliedSummary ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Applied
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3.5 h-3.5" />
                      Apply Summary
                    </>
                  )}
                </button>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                {result.tailoredSummary}
              </p>
            </section>
          )}

          {/* Experience Upgrades */}
          {result.experienceUpgrades.length > 0 && (
            <section className="pt-4 border-t border-slate-200 space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Role Bullet Rewrites
              </h3>
              {result.experienceUpgrades.map((upgrade) => {
                const isApplied = appliedExpIds.includes(upgrade.id);
                return (
                  <div
                    key={upgrade.id}
                    className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {upgrade.roleTitle}
                        </p>
                        <p className="text-xs text-slate-500">{upgrade.company}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          applyExperienceUpgrade(upgrade.id, upgrade.improvedBullets)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                          isApplied
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-900 text-white hover:bg-slate-800"
                        }`}
                      >
                        {isApplied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Applied
                          </>
                        ) : (
                          "Apply Bullets"
                        )}
                      </button>
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 leading-relaxed">
                      {upgrade.improvedBullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
