import { useState } from "react";
import { AlertCircle, CheckCircle2, ClipboardCheck, Loader2 } from "lucide-react";
import type { CVAnalysisResult, CVData } from "../types/cv";
import { analyzeCV } from "../lib/cvApi";

interface ATSReviewPanelProps {
  cv: CVData;
  onError: (msg: string) => void;
  onJumpToEditor: () => void;
}

export function ATSReviewPanel({
  cv,
  onError,
  onJumpToEditor,
}: ATSReviewPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [analysis, setAnalysis] = useState<CVAnalysisResult | null>(null);

  const handleAnalyze = async () => {
    setIsLoading(true);
    try {
      const data = await analyzeCV(cv);
      setAnalysis(data);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to run ATS review.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 flex items-start justify-between gap-4">
        <div>
          <h2
            className="text-lg font-semibold text-slate-950 tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            ATS & Editorial Review
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Run a structured check for impact verbs, clarity, completeness, and ATS parsing readiness.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleAnalyze}
        disabled={isLoading}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Reviewing your resume...
          </>
        ) : (
          <>
            <ClipboardCheck className="w-4 h-4" />
            {analysis ? "Re-run ATS Review" : "Analyze Current CV"}
          </>
        )}
      </button>

      {!analysis && !isLoading && (
        <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800">
            Ready to review {cv.personal.fullName || "your resume"}
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Checks contact completeness, quantified accomplishments, verb strength, and ATS scannability.
          </p>
        </div>
      )}

      {analysis && (
        <div className="space-y-6 pt-2">
          <section className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Editorial Summary
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {analysis.overallImpression}
            </p>
          </section>

          <section className="pt-4 border-t border-slate-200 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              ATS Readiness Checklist
            </h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
              {analysis.atsChecklist.map((item, idx) => (
                <div key={idx} className="p-3.5 flex items-start gap-3">
                  {item.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-slate-400">·</span>
                      <span
                        className={`text-[11px] font-medium ${
                          item.passed ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {item.passed ? "Passed" : "Needs attention"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      {item.note}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 pt-4 border-t border-slate-200">
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                What Works Well
              </h3>
              <ul className="list-disc pl-4 space-y-1.5 text-sm text-slate-700">
                {analysis.strengths.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </section>

            <section className="pt-4 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Priority Improvements
                </h3>
                <button
                  type="button"
                  onClick={onJumpToEditor}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                >
                  Edit in Resume Editor
                </button>
              </div>
              <ul className="list-disc pl-4 space-y-1.5 text-sm text-slate-700">
                {analysis.improvements.map((imp, idx) => (
                  <li key={idx}>{imp}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
