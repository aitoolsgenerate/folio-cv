import express from "express";
import type { Request, Response } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";
import "dotenv/config";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = "gemini-4-hydrogen";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function handleApiError(res: Response, err: unknown) {
  console.error("Gemini API error:", err);
  const message =
    err instanceof Error ? err.message : "An unexpected AI service error occurred.";
  const status =
    message.includes("GEMINI_API_KEY") || message.includes("API_KEY_INVALID")
      ? 400
      : message.includes("PERMISSION_DENIED")
        ? 403
        : message.includes("RESOURCE_EXHAUSTED")
          ? 429
          : 500;
  res.status(status).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health endpoint
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // 1. Generate Full CV from Prompt / Bio / LinkedIn text
  app.post("/api/cv/generate-full", async (req: Request, res: Response) => {
    try {
      const { prompt, targetRole, language } = req.body as {
        prompt?: string;
        targetRole?: string;
        language?: string;
      };

      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        res.status(400).json({ error: "Please describe your background or paste your notes." });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Create a complete, realistic, ATS-friendly professional CV structured from the user's background notes.
User Notes:
"""
${prompt.trim()}
"""
${targetRole ? `Target Role: ${targetRole}` : ""}
${language ? `Output Language: ${language}` : "Output Language: English"}

Guidelines:
- Write strong, quantified, action-verb-led bullet points (never invent impossible metrics, use realistic placeholders like "[X]%" only if needed, or concrete domain-appropriate phrasing).
- Keep professional summary to 3 crisp, high-impact sentences.
- Extract or synthesize realistic dates, education, skills, and optional projects based on the prompt without inventing bogus company names if the user gave real ones.`,
        config: {
          systemInstruction:
            "You are an executive career strategist and expert CV writer. Output clean, accurate JSON matching the requested schema.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              personal: {
                type: Type.OBJECT,
                properties: {
                  fullName: { type: Type.STRING },
                  jobTitle: { type: Type.STRING },
                  email: { type: Type.STRING },
                  phone: { type: Type.STRING },
                  location: { type: Type.STRING },
                  website: { type: Type.STRING },
                  linkedin: { type: Type.STRING },
                },
                required: ["fullName", "jobTitle", "email", "phone", "location"],
              },
              summary: { type: Type.STRING },
              experience: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    company: { type: Type.STRING },
                    role: { type: Type.STRING },
                    location: { type: Type.STRING },
                    startDate: { type: Type.STRING },
                    endDate: { type: Type.STRING },
                    current: { type: Type.BOOLEAN },
                    bullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["company", "role", "startDate", "endDate", "bullets"],
                },
              },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    institution: { type: Type.STRING },
                    degree: { type: Type.STRING },
                    location: { type: Type.STRING },
                    year: { type: Type.STRING },
                    details: { type: Type.STRING },
                  },
                  required: ["institution", "degree", "year"],
                },
              },
              skills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              languages: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              certifications: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    issuer: { type: Type.STRING },
                    year: { type: Type.STRING },
                    credentialId: { type: Type.STRING },
                  },
                  required: ["name"],
                },
              },
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    year: { type: Type.STRING },
                    link: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ["name", "description"],
                },
              },
              awards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    issuer: { type: Type.STRING },
                    year: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ["title"],
                },
              },
              socialLinks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    platform: { type: Type.STRING },
                    url: { type: Type.STRING },
                  },
                  required: ["platform", "url"],
                },
              },
            },
            required: ["personal", "summary", "experience", "education", "skills"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // 2. Polish or Draft Professional Summary
  app.post("/api/cv/polish-summary", async (req: Request, res: Response) => {
    try {
      const { currentSummary, jobTitle, experience, skills, mode } = req.body as {
        currentSummary?: string;
        jobTitle?: string;
        experience?: Array<{ role: string; company: string; bullets: string[] }>;
        skills?: string[];
        mode?: "polish" | "draft";
      };

      const ai = getAiClient();
      const expContext = (experience ?? [])
        .slice(0, 3)
        .map((e) => `${e.role} at ${e.company}: ${e.bullets.slice(0, 2).join("; ")}`)
        .join("\n");

      const prompt =
        mode === "draft" || !currentSummary?.trim()
          ? `Draft a crisp, authoritative 3-sentence professional CV summary for a ${jobTitle || "professional"}.
Recent experience:
${expContext || "Not specified yet."}
Core skills: ${(skills ?? []).join(", ") || "General professional skills"}
Avoid buzzwords like "synergy" or "passionate self-starter". Focus on scope, expertise, and measurable value.`
          : `Polish and elevate this CV professional summary into 3 concise, high-impact sentences suitable for senior recruiters and ATS systems. Preserve factual accuracy.
Target role: ${jobTitle || "Professional"}
Current summary:
"""
${currentSummary}
"""`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "Return only the polished professional summary paragraph as plain text. No markdown, no quotes, no preamble.",
        },
      });

      res.json({ summary: (response.text ?? "").trim() });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // 3. Enhance Experience Bullets
  app.post("/api/cv/enhance-bullets", async (req: Request, res: Response) => {
    try {
      const { role, company, bullets, targetRole } = req.body as {
        role?: string;
        company?: string;
        bullets?: string[];
        targetRole?: string;
      };

      const ai = getAiClient();
      const rawBullets = (bullets ?? []).filter((b) => b.trim().length > 0);
      const prompt =
        rawBullets.length > 0
          ? `Rewrite and strengthen these CV bullet points for the role "${role || "Team Member"}" at "${company || "Company"}".
${targetRole ? `Candidate's overall target role: ${targetRole}` : ""}
Current notes/bullets:
${rawBullets.map((b, i) => `${i + 1}. ${b}`).join("\n")}

Rules:
- Start every bullet with a strong past-tense action verb (or present tense if current role).
- Emphasize outcomes, scale, systems, and impact while staying faithful to the user's facts.
- Return 3 to 5 crisp, single-sentence bullets (max 24 words each).`
          : `Suggest 4 realistic, high-impact CV bullet points for someone who worked as "${role || "Specialist"}" at "${company || "Company"}".
${targetRole ? `Target role context: ${targetRole}` : ""}
Use concrete action verbs and clear impact structure (Action + Context + Result).`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            "You are an executive resume editor. Output JSON containing an array of crisp resume bullet strings without leading bullet symbols.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              bullets: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["bullets"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"bullets":[]}').trim());
      res.json({ bullets: parsed.bullets ?? [] });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // 4. Suggest Skills
  app.post("/api/cv/suggest-skills", async (req: Request, res: Response) => {
    try {
      const { jobTitle, existingSkills, experience } = req.body as {
        jobTitle?: string;
        existingSkills?: string[];
        experience?: Array<{ role: string; bullets: string[] }>;
      };

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Suggest 8 relevant, ATS-recognized professional & technical skills for a "${jobTitle || "Professional"}" that are NOT already in this list: ${(existingSkills ?? []).join(", ") || "None"}.
Experience context: ${(experience ?? []).map((e) => `${e.role}: ${e.bullets.join(" ")}`).join(" | ").slice(0, 800)}`,
        config: {
          systemInstruction:
            "Return concise, industry-standard skill names (1-3 words each) in JSON.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              skills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["skills"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"skills":[]}').trim());
      res.json({ skills: parsed.skills ?? [] });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // 5. Tailor CV to Job Description
  app.post("/api/cv/tailor-job", async (req: Request, res: Response) => {
    try {
      const { cv, jobDescription, targetCompany } = req.body as {
        cv?: Record<string, unknown>;
        jobDescription?: string;
        targetCompany?: string;
      };

      if (!jobDescription || !jobDescription.trim()) {
        res.status(400).json({ error: "Please paste a job description to tailor your CV." });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Compare the candidate's CV against the target Job Description${targetCompany ? ` at ${targetCompany}` : ""} and generate targeted improvements.

Candidate CV JSON:
${JSON.stringify(cv)}

Target Job Description:
"""
${jobDescription.trim()}
"""

Provide:
1. alignmentNote: 2-sentence honest editorial assessment of how well the CV currently aligns and the primary focus for tailoring.
2. missingKeywords: 5-10 concrete skills/keywords from the JD missing from the CV's skills list that are realistic to highlight.
3. tailoredSummary: A rewritten 3-sentence professional summary tailored specifically to this JD without fabricating facts.
4. experienceUpgrades: For up to 2 most recent roles in the CV, provide rewritten bullet points aligned with the JD's terminology and priorities (preserve the exact role id).`,
        config: {
          systemInstruction:
            "You are a senior technical & executive recruiter. Be truthful to the candidate's experience; optimize framing and terminology for the target role.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              alignmentNote: { type: Type.STRING },
              missingKeywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              tailoredSummary: { type: Type.STRING },
              experienceUpgrades: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    roleTitle: { type: Type.STRING },
                    company: { type: Type.STRING },
                    improvedBullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["id", "roleTitle", "company", "improvedBullets"],
                },
              },
            },
            required: [
              "alignmentNote",
              "missingKeywords",
              "tailoredSummary",
              "experienceUpgrades",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // 6. ATS & Editorial Critique
  app.post("/api/cv/analyze", async (req: Request, res: Response) => {
    try {
      const { cv } = req.body as { cv?: Record<string, unknown> };
      const ai = getAiClient();

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Perform a candid, constructive executive & ATS critique of this CV.
CV JSON:
${JSON.stringify(cv)}

Provide:
- overallImpression: 2-3 sentence editorial summary of the CV's positioning and clarity.
- strengths: 3 specific things working well.
- improvements: 4 concrete, actionable improvements (identifying weak verbs, missing quantification, missing contact/portfolio details, or clarity gaps).
- atsChecklist: 4 check items with label, passed (boolean), and short note (e.g., Contact Completeness, Quantified Impact, Action Verb Variety, Keyword Density).`,
        config: {
          systemInstruction:
            "You are a meticulous hiring manager and ATS specialist. Return structured JSON critique with zero fluff.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallImpression: { type: Type.STRING },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              improvements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              atsChecklist: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    passed: { type: Type.BOOLEAN },
                    note: { type: Type.STRING },
                  },
                  required: ["label", "passed", "note"],
                },
              },
            },
            required: ["overallImpression", "strengths", "improvements", "atsChecklist"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // 7. Generate Tailored Cover Letter
  app.post("/api/cv/cover-letter", async (req: Request, res: Response) => {
    try {
      const { cv, targetRole, targetCompany, jobDescription, tone } = req.body as {
        cv?: Record<string, unknown>;
        targetRole?: string;
        targetCompany?: string;
        jobDescription?: string;
        tone?: string;
      };

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Write a crisp, high-conviction 3-paragraph cover letter (under 320 words) based on the candidate's CV.
Candidate CV:
${JSON.stringify(cv)}

Target Role: ${targetRole || "Relevant Role"}
Target Company: ${targetCompany || "Hiring Team"}
Tone: ${tone || "Executive & Direct"}
${jobDescription ? `Job Description:\n${jobDescription}` : ""}

Format cleanly with:
- Salutation (e.g., Dear Hiring Team at ...)
- Opening hook connecting candidate's standout achievement to the role
- Middle evidence paragraph citing 2 specific experiences from the CV
- Closing call to action and professional sign-off with the candidate's full name.`,
        config: {
          systemInstruction:
            "Return only the ready-to-send cover letter body text. Avoid clichés like 'I am writing to express my enthusiastic interest'.",
        },
      });

      res.json({ letter: (response.text ?? "").trim() });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // Mount Vite middleware in dev or serve dist in production
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FolioCV server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
