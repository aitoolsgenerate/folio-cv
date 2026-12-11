# FolioCV — AI Resume & CV Studio

A responsive CV & resume builder with live A4 preview, six professional templates, bilingual English & Urdu (RTL) support, validated JSON export/import, print-ready multi-page PDF export, and optional Gemini AI writing tools.

## Features

- **Complete CV Form**: Personal details, optional profile photo, LinkedIn, portfolio website, social media links, professional summary, work experience, education, skills, languages, certifications, projects, and awards.
- **6 Professional Templates**: *Executive*, *Editorial*, *Swiss Grid*, *Photo Sidebar*, *Graduate*, and *Creative* — plus role starter examples for fresh graduates, students, teachers, IT engineers, business professionals, and creatives.
- **High-Quality Multi-Page PDF & MS Word (`.docx`) Export**: Export printable A4 PDFs or editable Microsoft Word (`.docx`) resumes preserving colors, typography, portrait photo, and English/Urdu (RTL) text.
- **Validated JSON Export & Import**: Downloads UTF-8 JSON with the complete CV schema (`personalInformation`, `experience`, `education`, `skills`, `languages`, `certifications`, `projects`, `awards`, `socialLinks`) and re-imports with schema validation.
- **AI Career Tools (Full-Stack Server)**: Draft full CVs from raw notes, polish summaries, enhance experience bullets, tailor to job descriptions, run an ATS review, and draft cover letters.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## GitHub Pages Static Deployment

The frontend is configured with `base: "./"` in `vite.config.ts` so all bundled assets use relative paths.

```bash
npm run build
```

Deploy the generated `dist/` folder to GitHub Pages (e.g., via `gh-pages` or GitHub Actions). Core CV editing, role examples, live preview, PDF export, and JSON export/import work 100% client-side with zero backend required.
