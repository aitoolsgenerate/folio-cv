import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TabStopPosition,
  TabStopType,
  TextRun,
  WidthType,
} from "docx";
import { ACCENT_COLORS } from "../data/sampleCV";
import type {
  AccentColorId,
  CVData,
  TextDirection,
} from "../types/cv";
import { buildSafeFilename } from "./cvJson";

interface LoadedWordImage {
  data: Uint8Array;
  type: "png" | "jpg" | "gif" | "bmp";
}

function detectImageTypeFromBytes(
  bytes: Uint8Array
): "png" | "jpg" | "gif" | "bmp" | null {
  if (bytes.length < 4) return null;
  // PNG: 89 50 4E 47
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  // GIF: 47 49 46 38
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return "gif";
  }
  // BMP: 42 4D
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return "bmp";
  }
  return null;
}

async function convertUrlToPngBytes(url: string): Promise<Uint8Array | null> {
  if (typeof document === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 240;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        // Center-crop square portrait
        const minDim = Math.min(img.naturalWidth || size, img.naturalHeight || size);
        const sx = ((img.naturalWidth || size) - minDim) / 2;
        const sy = ((img.naturalHeight || size) - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        canvas.toBlob((blob) => {
          if (!blob) {
            resolve(null);
            return;
          }
          blob
            .arrayBuffer()
            .then((buf) => resolve(new Uint8Array(buf)))
            .catch(() => resolve(null));
        }, "image/png");
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function loadImageForWord(photoUrl: string): Promise<LoadedWordImage | null> {
  if (!photoUrl) return null;
  try {
    const res = await fetch(photoUrl);
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const detected = detectImageTypeFromBytes(bytes);
    if (detected) {
      return { data: bytes, type: detected };
    }
    // Fallback for WebP/SVG/other browser formats: transcode to PNG
    const pngBytes = await convertUrlToPngBytes(photoUrl);
    if (pngBytes) {
      return { data: pngBytes, type: "png" };
    }
    return null;
  } catch {
    return null;
  }
}

function stripHash(hex: string): string {
  return hex.replace(/^#/, "");
}

function makeRun(
  text: string,
  options: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    color?: string;
    font?: string;
    isRtl?: boolean;
  } = {}
): TextRun {
  return new TextRun({
    text,
    bold: options.bold,
    italics: options.italics,
    size: options.size ?? 21, // 10.5pt
    color: options.color ?? "1E293B",
    font: options.font ?? "Calibri",
    rightToLeft: options.isRtl || undefined,
  });
}

function makeSectionHeading(
  title: string,
  accentHex: string,
  isRtl: boolean
): Paragraph {
  return new Paragraph({
    bidirectional: isRtl || undefined,
    alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
    keepNext: true,
    spacing: { before: 240, after: 100 },
    border: {
      bottom: {
        color: "CBD5E1",
        space: 4,
        style: BorderStyle.SINGLE,
        size: 6,
      },
    },
    children: [
      makeRun(title.toUpperCase(), {
        bold: true,
        size: 20, // 10pt
        color: accentHex,
        isRtl,
      }),
    ],
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadCVAsWord(
  cv: CVData,
  options: {
    accent: AccentColorId;
    direction?: TextDirection;
  }
): Promise<string> {
  const isRtl = options.direction === "rtl";
  const accentHex = stripHash(ACCENT_COLORS[options.accent].hex);
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

  const {
    personal,
    summary,
    experience,
    education,
    skills,
    languages,
    certifications,
    projects,
    awards,
    socialLinks,
  } = cv;

  const extraSocialItems = (socialLinks ?? [])
    .filter((s) => s.url.trim())
    .map((s) => (s.platform.trim() ? `${s.platform}: ${s.url}` : s.url));

  const contactItems = [
    personal.email,
    personal.phone,
    personal.location,
    personal.website,
    personal.linkedin,
    ...extraSocialItems,
  ].filter((item) => Boolean(item && item.trim()));

  const wordImage =
    personal.showPhoto && personal.photoUrl
      ? await loadImageForWord(personal.photoUrl)
      : null;

  const headerTextParagraphs: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      spacing: { before: 0, after: 40 },
      children: [
        makeRun(personal.fullName || "Your Full Name", {
          bold: true,
          size: 40, // 20pt
          color: "0F172A",
          isRtl,
        }),
      ],
    }),
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      spacing: { before: 0, after: 80 },
      children: [
        makeRun(personal.jobTitle || "Professional Title", {
          bold: true,
          size: 24, // 12pt
          color: accentHex,
          isRtl,
        }),
      ],
    }),
  ];

  if (contactItems.length > 0) {
    headerTextParagraphs.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 40 },
        children: [
          makeRun(contactItems.join("  ·  "), {
            size: 19, // 9.5pt
            color: "475569",
            isRtl,
          }),
        ],
      })
    );
  }

  const children: Array<Paragraph | Table> = [];

  if (wordImage) {
    const textCell = new TableCell({
      width: { size: 82, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        bottom: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
        left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      },
      margins: { bottom: 140 },
      children: headerTextParagraphs,
    });

    const imageCell = new TableCell({
      width: { size: 18, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        bottom: { style: BorderStyle.SINGLE, size: 8, color: accentHex },
        left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      },
      margins: { bottom: 140 },
      children: [
        new Paragraph({
          alignment: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
          children: [
            new ImageRun({
              type: wordImage.type,
              data: wordImage.data,
              transformation: {
                width: 76,
                height: 76,
              },
            }),
          ],
        }),
      ],
    });

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        },
        rows: [
          new TableRow({
            children: isRtl
              ? [imageCell, textCell]
              : [textCell, imageCell],
          }),
        ],
      })
    );
  } else {
    children.push(...headerTextParagraphs);
    children.push(
      new Paragraph({
        spacing: { before: 40, after: 80 },
        border: {
          bottom: {
            color: accentHex,
            space: 1,
            style: BorderStyle.SINGLE,
            size: 8,
          },
        },
        children: [],
      })
    );
  }

  // Summary
  if (summary.trim()) {
    children.push(makeSectionHeading("Professional Summary", accentHex, isRtl));
    children.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 20, after: 100, line: 276 },
        children: [
          makeRun(summary.trim(), {
            size: 21,
            color: "334155",
            isRtl,
          }),
        ],
      })
    );
  }

  // Experience
  const validExp = (experience ?? []).filter(
    (e) => e.role.trim() || e.company.trim()
  );
  if (validExp.length > 0) {
    children.push(makeSectionHeading("Work Experience", accentHex, isRtl));
    for (const exp of validExp) {
      const dateRange = [
        exp.startDate,
        exp.current ? "Present" : exp.endDate,
      ]
        .filter(Boolean)
        .join(" – ");

      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          keepLines: true,
          spacing: { before: 120, after: 20 },
          tabStops: dateRange
            ? [
                {
                  type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
                  position: TabStopPosition.MAX,
                },
              ]
            : undefined,
          children: [
            makeRun(exp.role || "Role Title", {
              bold: true,
              size: 22, // 11pt
              color: "0F172A",
              isRtl,
            }),
            ...(dateRange
              ? [
                  makeRun(`\t${dateRange}`, {
                    size: 19,
                    color: "64748B",
                    isRtl,
                  }),
                ]
              : []),
          ],
        })
      );

      const companyLine = [exp.company, exp.location]
        .filter(Boolean)
        .join(" · ");
      if (companyLine) {
        children.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            keepNext: true,
            spacing: { before: 0, after: 50 },
            children: [
              makeRun(companyLine, {
                bold: true,
                size: 20,
                color: "475569",
                isRtl,
              }),
            ],
          })
        );
      }

      const validBullets = exp.bullets.filter((b) => b.trim());
      for (const bullet of validBullets) {
        children.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 10, after: 40, line: 264 },
            children: [
              makeRun(bullet.trim(), {
                size: 20,
                color: "334155",
                isRtl,
              }),
            ],
          })
        );
      }
    }
  }

  // Education
  const validEdu = (education ?? []).filter(
    (e) => e.institution.trim() || e.degree.trim()
  );
  if (validEdu.length > 0) {
    children.push(makeSectionHeading("Education", accentHex, isRtl));
    for (const edu of validEdu) {
      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 100, after: 20 },
          tabStops: edu.year
            ? [
                {
                  type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
                  position: TabStopPosition.MAX,
                },
              ]
            : undefined,
          children: [
            makeRun(edu.degree || "Degree", {
              bold: true,
              size: 21,
              color: "0F172A",
              isRtl,
            }),
            ...(edu.year
              ? [
                  makeRun(`\t${edu.year}`, {
                    size: 19,
                    color: "64748B",
                    isRtl,
                  }),
                ]
              : []),
          ],
        })
      );

      const instLine = [edu.institution, edu.location, edu.details]
        .filter(Boolean)
        .join(" · ");
      if (instLine) {
        children.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 60 },
            children: [
              makeRun(instLine, {
                size: 20,
                color: "475569",
                isRtl,
              }),
            ],
          })
        );
      }
    }
  }

  // Projects
  const validProjects = (projects ?? []).filter(
    (p) => p.name.trim() || p.description.trim()
  );
  if (validProjects.length > 0) {
    children.push(makeSectionHeading("Projects", accentHex, isRtl));
    for (const proj of validProjects) {
      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 100, after: 20 },
          tabStops: proj.year
            ? [
                {
                  type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
                  position: TabStopPosition.MAX,
                },
              ]
            : undefined,
          children: [
            makeRun(proj.name, {
              bold: true,
              size: 21,
              color: "0F172A",
              isRtl,
            }),
            ...(proj.subtitle
              ? [
                  makeRun(` — ${proj.subtitle}`, {
                    size: 20,
                    color: "475569",
                    isRtl,
                  }),
                ]
              : []),
            ...(proj.year
              ? [
                  makeRun(`\t${proj.year}`, {
                    size: 19,
                    color: "64748B",
                    isRtl,
                  }),
                ]
              : []),
          ],
        })
      );
      if (proj.link) {
        children.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 20 },
            children: [
              makeRun(proj.link, {
                size: 19,
                color: accentHex,
                isRtl,
              }),
            ],
          })
        );
      }
      if (proj.description) {
        children.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 60, line: 264 },
            children: [
              makeRun(proj.description, {
                size: 20,
                color: "334155",
                isRtl,
              }),
            ],
          })
        );
      }
    }
  }

  // Certifications
  const validCerts = (certifications ?? []).filter(
    (c) => c.name.trim() || c.issuer.trim()
  );
  if (validCerts.length > 0) {
    children.push(makeSectionHeading("Certifications", accentHex, isRtl));
    for (const cert of validCerts) {
      const meta = [cert.issuer, cert.credentialId ? `ID: ${cert.credentialId}` : ""]
        .filter(Boolean)
        .join(" · ");
      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 40, after: 40 },
          tabStops: cert.year
            ? [
                {
                  type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
                  position: TabStopPosition.MAX,
                },
              ]
            : undefined,
          children: [
            makeRun(cert.name, {
              bold: true,
              size: 20,
              color: "0F172A",
              isRtl,
            }),
            ...(meta
              ? [
                  makeRun(` · ${meta}`, {
                    size: 20,
                    color: "475569",
                    isRtl,
                  }),
                ]
              : []),
            ...(cert.year
              ? [
                  makeRun(`\t${cert.year}`, {
                    size: 19,
                    color: "64748B",
                    isRtl,
                  }),
                ]
              : []),
          ],
        })
      );
    }
  }

  // Awards
  const validAwards = (awards ?? []).filter(
    (a) => a.title.trim() || a.issuer.trim()
  );
  if (validAwards.length > 0) {
    children.push(makeSectionHeading("Awards & Honors", accentHex, isRtl));
    for (const award of validAwards) {
      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: Boolean(award.description),
          spacing: { before: 40, after: 20 },
          tabStops: award.year
            ? [
                {
                  type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
                  position: TabStopPosition.MAX,
                },
              ]
            : undefined,
          children: [
            makeRun(award.title, {
              bold: true,
              size: 20,
              color: "0F172A",
              isRtl,
            }),
            ...(award.issuer
              ? [
                  makeRun(` · ${award.issuer}`, {
                    size: 20,
                    color: "475569",
                    isRtl,
                  }),
                ]
              : []),
            ...(award.year
              ? [
                  makeRun(`\t${award.year}`, {
                    size: 19,
                    color: "64748B",
                    isRtl,
                  }),
                ]
              : []),
          ],
        })
      );
      if (award.description) {
        children.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 50 },
            children: [
              makeRun(award.description, {
                size: 19,
                color: "475569",
                isRtl,
              }),
            ],
          })
        );
      }
    }
  }

  // Skills & Languages
  if (skills.length > 0 || languages.length > 0) {
    children.push(makeSectionHeading("Skills & Languages", accentHex, isRtl));
    if (skills.length > 0) {
      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 40, after: 40, line: 264 },
          children: [
            makeRun("Skills: ", {
              bold: true,
              size: 20,
              color: "0F172A",
              isRtl,
            }),
            makeRun(skills.join(" · "), {
              size: 20,
              color: "334155",
              isRtl,
            }),
          ],
        })
      );
    }
    if (languages.length > 0) {
      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 40 },
          children: [
            makeRun("Languages: ", {
              bold: true,
              size: 20,
              color: "0F172A",
              isRtl,
            }),
            makeRun(languages.join(" · "), {
              size: 20,
              color: "334155",
              isRtl,
            }),
          ],
        })
      );
    }
  }

  const doc = new Document({
    creator: personal.fullName || "FolioCV",
    title: `${personal.fullName || "Resume"} — CV`,
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips
              height: 16838, // A4 height in twips
            },
            margin: {
              top: 850,
              bottom: 850,
              left: 960,
              right: 960,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const filename = buildSafeFilename(personal.fullName, "docx");
  triggerBlobDownload(blob, filename);
  return filename;
}

export async function downloadCoverLetterAsWord(
  cv: CVData,
  letter: string,
  options: {
    accent: AccentColorId;
    direction?: TextDirection;
  }
): Promise<string> {
  const isRtl = options.direction === "rtl";
  const accentHex = stripHash(ACCENT_COLORS[options.accent].hex);
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

  const paragraphs: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      spacing: { before: 0, after: 40 },
      children: [
        makeRun(cv.personal.fullName || "Your Full Name", {
          bold: true,
          size: 36,
          color: "0F172A",
          isRtl,
        }),
      ],
    }),
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      spacing: { before: 0, after: 80 },
      children: [
        makeRun(cv.personal.jobTitle || "Candidate", {
          bold: true,
          size: 22,
          color: accentHex,
          isRtl,
        }),
      ],
    }),
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      spacing: { before: 0, after: 200 },
      border: {
        bottom: {
          color: accentHex,
          space: 6,
          style: BorderStyle.SINGLE,
          size: 8,
        },
      },
      children: [
        makeRun(
          [cv.personal.email, cv.personal.phone, cv.personal.location]
            .filter(Boolean)
            .join("  ·  "),
          {
            size: 19,
            color: "475569",
            isRtl,
          }
        ),
      ],
    }),
  ];

  for (const block of letter.split(/\n{2,}/)) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    paragraphs.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 60, after: 120, line: 288 },
        children: [
          makeRun(trimmed, {
            size: 22,
            color: "1E293B",
            isRtl,
          }),
        ],
      })
    );
  }

  const doc = new Document({
    creator: cv.personal.fullName || "FolioCV",
    title: `${cv.personal.fullName || "Candidate"} — Cover Letter`,
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 1080, bottom: 1080, left: 1120, right: 1120 },
          },
        },
        children: paragraphs,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const baseName = buildSafeFilename(cv.personal.fullName, "docx").replace(
    /\.docx$/i,
    ""
  );
  const filename = `${baseName}-cover-letter.docx`;
  triggerBlobDownload(blob, filename);
  return filename;
}
