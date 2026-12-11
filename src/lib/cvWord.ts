import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TabStopType,
  TextRun,
  VerticalAlignTable,
  WidthType,
} from "docx";
import { ACCENT_COLORS } from "../data/sampleCV";
import type {
  AccentColorId,
  CVData,
  TemplateId,
  TextDirection,
} from "../types/cv";
import { buildSafeFilename } from "./cvJson";

interface LoadedWordImage {
  data: Uint8Array;
  type: "png" | "jpg" | "gif" | "bmp";
}

const NO_BORDER = {
  style: BorderStyle.NONE,
  size: 0,
  color: "auto",
} as const;

const NO_TABLE_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER,
} as const;

const NO_CELL_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
} as const;

function stripHash(hex: string): string {
  return hex.replace(/^#/, "").toUpperCase();
}

function getInitials(fullName: string): string {
  const initials = (fullName || "CV")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return initials || "CV";
}

function detectImageTypeFromBytes(
  bytes: Uint8Array
): "png" | "jpg" | "gif" | "bmp" | null {
  if (bytes.length < 4) return null;
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "png";
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38
  ) {
    return "gif";
  }
  if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
    return "bmp";
  }
  return null;
}

function decodeBase64DataUrl(dataUrl: string): Uint8Array | null {
  const match = /^data:[^;]+;base64,(.+)$/i.exec(dataUrl);
  if (!match) return null;
  try {
    const binary = atob(match[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function convertUrlToSquarePngBytes(
  url: string
): Promise<Uint8Array | null> {
  if (typeof document === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(url)) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      try {
        const size = 280;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        const w = img.naturalWidth || size;
        const h = img.naturalHeight || size;
        const minDim = Math.min(w, h);
        const sx = (w - minDim) / 2;
        const sy = (h - minDim) / 2;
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

async function loadImageForWord(
  photoUrl: string
): Promise<LoadedWordImage | null> {
  if (!photoUrl || !photoUrl.trim()) return null;

  // Prefer square-cropped PNG via browser canvas for consistent aspect ratio & WebP/SVG support
  const squarePng = await convertUrlToSquarePngBytes(photoUrl);
  if (squarePng && squarePng.length > 8) {
    return { data: squarePng, type: "png" };
  }

  // Fallback for direct data URLs or Node test environment
  if (photoUrl.startsWith("data:")) {
    const raw = decodeBase64DataUrl(photoUrl);
    if (raw) {
      const detected = detectImageTypeFromBytes(raw);
      if (detected) return { data: raw, type: detected };
    }
    return null;
  }

  try {
    const res = await fetch(photoUrl);
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const detected = detectImageTypeFromBytes(bytes);
    if (detected) {
      return { data: bytes, type: detected };
    }
    return null;
  } catch {
    return null;
  }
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
    size: options.size ?? 20, // 10pt
    color: options.color ?? "334155",
    font: options.font ?? "Calibri",
    rightToLeft: options.isRtl || undefined,
  });
}

function makeInitialsBadgeTable(
  fullName: string,
  fillHex: string,
  textHex: string,
  sizeTwips = 1160
): Table {
  return new Table({
    width: { size: sizeTwips, type: WidthType.DXA },
    columnWidths: [sizeTwips],
    layout: TableLayoutType.FIXED,
    borders: NO_TABLE_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        height: { value: sizeTwips, rule: "exact" },
        children: [
          new TableCell({
            width: { size: sizeTwips, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.CENTER,
            shading: {
              type: ShadingType.CLEAR,
              fill: fillHex,
              color: "auto",
            },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
              left: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
              right: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
            },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  makeRun(getInitials(fullName), {
                    bold: true,
                    size: 32,
                    color: textHex,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function makePhotoOrAvatarBlock(
  wordImage: LoadedWordImage | null,
  fullName: string,
  options: {
    px: number;
    align: (typeof AlignmentType)[keyof typeof AlignmentType];
    badgeFillHex: string;
    badgeTextHex: string;
  }
): Array<Paragraph | Table> {
  if (wordImage) {
    return [
      new Paragraph({
        alignment: options.align,
        spacing: { before: 0, after: 0 },
        children: [
          new ImageRun({
            type: wordImage.type,
            data: wordImage.data,
            transformation: {
              width: options.px,
              height: options.px,
            },
          }),
        ],
      }),
    ];
  }
  return [
    makeInitialsBadgeTable(
      fullName,
      options.badgeFillHex,
      options.badgeTextHex,
      Math.round(options.px * 14)
    ),
  ];
}

function makeSectionHeading(
  title: string,
  accentHex: string,
  isRtl: boolean,
  options: {
    borderColor?: string;
    size?: number;
    spaceBefore?: number;
    spaceAfter?: number;
    textColor?: string;
    noBorder?: boolean;
  } = {}
): Paragraph {
  return new Paragraph({
    bidirectional: isRtl || undefined,
    alignment: isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
    keepNext: true,
    spacing: {
      before: options.spaceBefore ?? 200,
      after: options.spaceAfter ?? 80,
    },
    border: options.noBorder
      ? undefined
      : {
          bottom: {
            color: options.borderColor ?? "CBD5E1",
            space: 4,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
    children: [
      makeRun(title.toUpperCase(), {
        bold: true,
        size: options.size ?? 19,
        color: options.textColor ?? accentHex,
        isRtl,
      }),
    ],
  });
}

function makeExperienceParagraphs(
  exp: CVData["experience"][number],
  tabStopTwips: number,
  isRtl: boolean,
  options: {
    compact?: boolean;
  } = {}
): Paragraph[] {
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const dateRange = [exp.startDate, exp.current ? "Present" : exp.endDate]
    .filter(Boolean)
    .join(" – ");

  const list: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      keepNext: true,
      keepLines: true,
      spacing: { before: options.compact ? 80 : 110, after: 20 },
      tabStops: dateRange
        ? [
            {
              type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
              position: tabStopTwips,
            },
          ]
        : undefined,
      children: [
        makeRun(exp.role || "Role Title", {
          bold: true,
          size: 21,
          color: "0F172A",
          isRtl,
        }),
        ...(dateRange
          ? [
              makeRun(`\t${dateRange}`, {
                size: 18,
                color: "64748B",
                isRtl,
              }),
            ]
          : []),
      ],
    }),
  ];

  const companyLine = [exp.company, exp.location].filter(Boolean).join(" · ");
  if (companyLine) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        keepNext: true,
        spacing: { before: 0, after: 40 },
        children: [
          makeRun(companyLine, {
            bold: true,
            size: 19,
            color: "475569",
            isRtl,
          }),
        ],
      })
    );
  }

  for (const bullet of exp.bullets.filter((b) => b.trim())) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        bullet: { level: 0 },
        spacing: { before: 10, after: 35, line: 256 },
        children: [
          makeRun(bullet.trim(), {
            size: 19,
            color: "334155",
            isRtl,
          }),
        ],
      })
    );
  }

  return list;
}

function makeProjectParagraphs(
  proj: CVData["projects"][number],
  tabStopTwips: number,
  accentHex: string,
  isRtl: boolean
): Paragraph[] {
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const list: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      keepNext: true,
      spacing: { before: 90, after: 20 },
      tabStops: proj.year
        ? [
            {
              type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
              position: tabStopTwips,
            },
          ]
        : undefined,
      children: [
        makeRun(proj.name, {
          bold: true,
          size: 20,
          color: "0F172A",
          isRtl,
        }),
        ...(proj.subtitle
          ? [
              makeRun(` · ${proj.subtitle}`, {
                size: 19,
                color: "64748B",
                isRtl,
              }),
            ]
          : []),
        ...(proj.year
          ? [
              makeRun(`\t${proj.year}`, {
                size: 18,
                color: "64748B",
                isRtl,
              }),
            ]
          : []),
      ],
    }),
  ];

  if (proj.link) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        keepNext: Boolean(proj.description),
        spacing: { before: 0, after: 20 },
        children: [
          makeRun(proj.link, {
            size: 18,
            color: accentHex,
            isRtl,
          }),
        ],
      })
    );
  }

  if (proj.description) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 50, line: 256 },
        children: [
          makeRun(proj.description, {
            size: 19,
            color: "334155",
            isRtl,
          }),
        ],
      })
    );
  }

  return list;
}

function makeAwardParagraphs(
  award: CVData["awards"][number],
  tabStopTwips: number,
  isRtl: boolean,
  onDark = false
): Paragraph[] {
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const list: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      keepNext: Boolean(award.description),
      spacing: { before: 70, after: 20 },
      tabStops: award.year
        ? [
            {
              type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
              position: tabStopTwips,
            },
          ]
        : undefined,
      children: [
        makeRun(award.title, {
          bold: true,
          size: 19,
          color: onDark ? "FFFFFF" : "0F172A",
          isRtl,
        }),
        ...(award.issuer
          ? [
              makeRun(` · ${award.issuer}`, {
                size: 19,
                color: onDark ? "E2E8F0" : "475569",
                isRtl,
              }),
            ]
          : []),
        ...(award.year
          ? [
              makeRun(`\t${award.year}`, {
                size: 18,
                color: onDark ? "CBD5E1" : "64748B",
                isRtl,
              }),
            ]
          : []),
      ],
    }),
  ];
  if (award.description) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 40 },
        children: [
          makeRun(award.description, {
            size: 18,
            color: onDark ? "CBD5E1" : "475569",
            isRtl,
          }),
        ],
      })
    );
  }
  return list;
}

function makeEducationParagraphs(
  edu: CVData["education"][number],
  isRtl: boolean,
  options: { onDark?: boolean; tabStopTwips?: number } = {}
): Paragraph[] {
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const onDark = Boolean(options.onDark);
  const list: Paragraph[] = [];

  if (options.tabStopTwips && edu.year) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        keepNext: true,
        spacing: { before: 80, after: 15 },
        tabStops: [
          {
            type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
            position: options.tabStopTwips,
          },
        ],
        children: [
          makeRun(edu.degree || "Degree", {
            bold: true,
            size: 20,
            color: onDark ? "FFFFFF" : "0F172A",
            isRtl,
          }),
          makeRun(`\t${edu.year}`, {
            size: 18,
            color: onDark ? "CBD5E1" : "64748B",
            isRtl,
          }),
        ],
      })
    );
    const meta = [edu.institution, edu.location, edu.details]
      .filter(Boolean)
      .join(" · ");
    if (meta) {
      list.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 50 },
          children: [
            makeRun(meta, {
              size: 19,
              color: onDark ? "E2E8F0" : "475569",
              isRtl,
            }),
          ],
        })
      );
    }
    return list;
  }

  list.push(
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      keepNext: true,
      spacing: { before: 70, after: 15 },
      children: [
        makeRun(edu.degree || "Degree", {
          bold: true,
          size: 19,
          color: onDark ? "FFFFFF" : "0F172A",
          isRtl,
        }),
      ],
    })
  );
  if (edu.institution) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        keepNext: Boolean(edu.year || edu.details),
        spacing: { before: 0, after: 10 },
        children: [
          makeRun(edu.institution, {
            size: 18,
            color: onDark ? "E2E8F0" : "475569",
            isRtl,
          }),
        ],
      })
    );
  }
  const meta = [edu.year, edu.location].filter(Boolean).join(" · ");
  if (meta) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: edu.details ? 10 : 45 },
        children: [
          makeRun(meta, {
            size: 17,
            color: onDark ? "CBD5E1" : "64748B",
            isRtl,
          }),
        ],
      })
    );
  }
  if (edu.details) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 45 },
        children: [
          makeRun(edu.details, {
            size: 17,
            color: onDark ? "E2E8F0" : "64748B",
            isRtl,
          }),
        ],
      })
    );
  }
  return list;
}

function makeCertParagraphs(
  cert: CVData["certifications"][number],
  isRtl: boolean,
  tabStopTwips?: number
): Paragraph[] {
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  if (tabStopTwips) {
    const meta = [
      cert.issuer,
      cert.credentialId ? `ID: ${cert.credentialId}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return [
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 50, after: 35 },
        tabStops: cert.year
          ? [
              {
                type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
                position: tabStopTwips,
              },
            ]
          : undefined,
        children: [
          makeRun(cert.name, { bold: true, size: 19, color: "0F172A", isRtl }),
          ...(meta
            ? [makeRun(` · ${meta}`, { size: 19, color: "475569", isRtl })]
            : []),
          ...(cert.year
            ? [makeRun(`\t${cert.year}`, { size: 18, color: "64748B", isRtl })]
            : []),
        ],
      }),
    ];
  }

  const out: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      keepNext: true,
      spacing: { before: 60, after: 10 },
      children: [
        makeRun(cert.name, { bold: true, size: 19, color: "0F172A", isRtl }),
      ],
    }),
  ];
  const sub = [cert.issuer, cert.year].filter(Boolean).join(" · ");
  if (sub) {
    out.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: cert.credentialId ? 10 : 40 },
        children: [makeRun(sub, { size: 17, color: "475569", isRtl })],
      })
    );
  }
  if (cert.credentialId) {
    out.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 40 },
        children: [
          makeRun(`ID: ${cert.credentialId}`, {
            size: 16,
            color: "64748B",
            isRtl,
          }),
        ],
      })
    );
  }
  return out;
}

function makeStandardHeader(
  cv: CVData,
  contactItems: string[],
  wordImage: LoadedWordImage | null,
  accentHex: string,
  contentWidth: number,
  isRtl: boolean,
  options: {
    nameFont?: string;
    nameSize?: number;
    borderColor?: string;
    borderSize?: number;
    softBgHex?: string;
  } = {}
): Table {
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const showAvatarSlot = Boolean(cv.personal.showPhoto);
  const avatarColWidth = 1400;
  const textColWidth = showAvatarSlot ? contentWidth - avatarColWidth : contentWidth;

  const textParagraphs: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      spacing: { before: 0, after: 35 },
      children: [
        makeRun(cv.personal.fullName || "Your Full Name", {
          bold: true,
          size: options.nameSize ?? 42,
          color: "0F172A",
          font: options.nameFont ?? "Calibri",
          isRtl,
        }),
      ],
    }),
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      spacing: { before: 0, after: 70 },
      children: [
        makeRun(cv.personal.jobTitle || "Target Professional Title", {
          bold: true,
          size: 23,
          color: accentHex,
          isRtl,
        }),
      ],
    }),
  ];

  if (contactItems.length > 0) {
    textParagraphs.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 20 },
        children: [
          makeRun(contactItems.join("  ·  "), {
            size: 18,
            color: "475569",
            isRtl,
          }),
        ],
      })
    );
  }

  const bottomBorder = {
    style: BorderStyle.SINGLE,
    size: options.borderSize ?? 8,
    color: options.borderColor ?? accentHex,
  } as const;

  const cellShading = options.softBgHex
    ? { type: ShadingType.CLEAR, fill: options.softBgHex, color: "auto" }
    : undefined;

  const cellMargins = options.softBgHex
    ? { top: 180, bottom: 180, left: 200, right: 200 }
    : { top: 40, bottom: 140, left: 0, right: 0 };

  const textCell = new TableCell({
    width: { size: textColWidth, type: WidthType.DXA },
    verticalAlign: VerticalAlignTable.CENTER,
    shading: cellShading,
    margins: cellMargins,
    borders: {
      top: NO_BORDER,
      left: NO_BORDER,
      right: NO_BORDER,
      bottom: bottomBorder,
    },
    children: textParagraphs,
  });

  if (!showAvatarSlot) {
    return new Table({
      width: { size: contentWidth, type: WidthType.DXA },
      columnWidths: [contentWidth],
      layout: TableLayoutType.FIXED,
      borders: NO_TABLE_BORDERS,
      rows: [new TableRow({ cantSplit: true, children: [textCell] })],
    });
  }

  const avatarCell = new TableCell({
    width: { size: avatarColWidth, type: WidthType.DXA },
    verticalAlign: VerticalAlignTable.CENTER,
    shading: cellShading,
    margins: options.softBgHex
      ? { top: 180, bottom: 180, left: 120, right: 200 }
      : { top: 40, bottom: 140, left: 80, right: 0 },
    borders: {
      top: NO_BORDER,
      left: NO_BORDER,
      right: NO_BORDER,
      bottom: bottomBorder,
    },
    children: makePhotoOrAvatarBlock(wordImage, cv.personal.fullName, {
      px: 72,
      align: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
      badgeFillHex: accentHex,
      badgeTextHex: "FFFFFF",
    }),
  });

  return new Table({
    width: { size: contentWidth, type: WidthType.DXA },
    columnWidths: isRtl
      ? [avatarColWidth, textColWidth]
      : [textColWidth, avatarColWidth],
    layout: TableLayoutType.FIXED,
    borders: NO_TABLE_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        children: isRtl ? [avatarCell, textCell] : [textCell, avatarCell],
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

export async function buildCVWordDocument(
  cv: CVData,
  options: {
    template?: TemplateId;
    accent: AccentColorId;
    direction?: TextDirection;
  }
): Promise<Document> {
  const template: TemplateId = options.template ?? "executive";
  const isRtl = options.direction === "rtl";
  const accentObj = ACCENT_COLORS[options.accent];
  const accentHex = stripHash(accentObj.hex);
  const softBgHex = stripHash(accentObj.softBg);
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

  const validExp = (experience ?? []).filter(
    (e) => e.role.trim() || e.company.trim()
  );
  const validEdu = (education ?? []).filter(
    (e) => e.institution.trim() || e.degree.trim()
  );
  const validCerts = (certifications ?? []).filter(
    (c) => c.name.trim() || c.issuer.trim()
  );
  const validProjects = (projects ?? []).filter(
    (p) => p.name.trim() || p.description.trim()
  );
  const validAwards = (awards ?? []).filter(
    (a) => a.title.trim() || a.issuer.trim()
  );

  const wordImage =
    personal.showPhoto && personal.photoUrl
      ? await loadImageForWord(personal.photoUrl)
      : null;

  // A4 width = 11906 twips, height = 16838 twips
  const margin =
    template === "sidebar" || template === "creative" ? 576 : 680; // 0.4in vs ~0.47in
  const contentWidth = 11906 - margin * 2;
  const children: Array<Paragraph | Table> = [];

  // =========================================================================
  // 1. PHOTO SIDEBAR TEMPLATE (~33% Dark Accent Sidebar + ~67% White Main)
  // =========================================================================
  if (template === "sidebar") {
    const sidebarWidth = 3550; // ~33%
    const mainWidth = contentWidth - sidebarWidth; // ~67%
    const mainInnerTabStop = mainWidth - 520; // inner width minus cell padding

    const sidebarChildren: Array<Paragraph | Table> = [];

    if (personal.showPhoto) {
      sidebarChildren.push(
        ...makePhotoOrAvatarBlock(wordImage, personal.fullName, {
          px: 92,
          align: align,
          badgeFillHex: "FFFFFF",
          badgeTextHex: accentHex,
        })
      );
      sidebarChildren.push(
        new Paragraph({ spacing: { before: 0, after: 100 }, children: [] })
      );
    }

    sidebarChildren.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 30 },
        children: [
          makeRun(personal.fullName || "Your Full Name", {
            bold: true,
            size: 34,
            color: "FFFFFF",
            isRtl,
          }),
        ],
      }),
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 140 },
        children: [
          makeRun(personal.jobTitle || "Target Professional Title", {
            size: 20,
            color: "E2E8F0",
            isRtl,
          }),
        ],
      })
    );

    // Sidebar Contact
    sidebarChildren.push(
      makeSectionHeading("Contact", "FFFFFF", isRtl, {
        textColor: "E2E8F0",
        borderColor: "94A3B8",
        size: 17,
        spaceBefore: 120,
        spaceAfter: 60,
      })
    );
    if (contactItems.length > 0) {
      for (const item of contactItems) {
        sidebarChildren.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 15, after: 30 },
            children: [
              makeRun(item, { size: 18, color: "FFFFFF", isRtl }),
            ],
          })
        );
      }
    }

    // Sidebar Skills
    if (skills.length > 0) {
      sidebarChildren.push(
        makeSectionHeading("Core Skills", "FFFFFF", isRtl, {
          textColor: "E2E8F0",
          borderColor: "94A3B8",
          size: 17,
          spaceBefore: 160,
          spaceAfter: 60,
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 60, line: 264 },
          children: [
            makeRun(skills.join(" · "), {
              size: 18,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        })
      );
    }

    // Sidebar Education
    if (validEdu.length > 0) {
      sidebarChildren.push(
        makeSectionHeading("Education", "FFFFFF", isRtl, {
          textColor: "E2E8F0",
          borderColor: "94A3B8",
          size: 17,
          spaceBefore: 160,
          spaceAfter: 60,
        })
      );
      for (const edu of validEdu) {
        sidebarChildren.push(
          ...makeEducationParagraphs(edu, isRtl, { onDark: true })
        );
      }
    }

    // Sidebar Languages
    if (languages.length > 0) {
      sidebarChildren.push(
        makeSectionHeading("Languages", "FFFFFF", isRtl, {
          textColor: "E2E8F0",
          borderColor: "94A3B8",
          size: 17,
          spaceBefore: 160,
          spaceAfter: 60,
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 40 },
          children: [
            makeRun(languages.join(" · "), {
              size: 18,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        })
      );
    }

    // Main Right Column
    const mainChildren: Paragraph[] = [];
    if (summary.trim()) {
      mainChildren.push(
        makeSectionHeading("Profile", accentHex, isRtl, {
          spaceBefore: 0,
          spaceAfter: 70,
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 10, after: 80, line: 270 },
          children: [makeRun(summary.trim(), { size: 20, color: "334155", isRtl })],
        })
      );
    }

    if (validExp.length > 0) {
      mainChildren.push(
        makeSectionHeading("Experience", accentHex, isRtl, {
          spaceBefore: mainChildren.length ? 160 : 0,
        })
      );
      for (const exp of validExp) {
        mainChildren.push(
          ...makeExperienceParagraphs(exp, mainInnerTabStop, isRtl)
        );
      }
    }

    if (validProjects.length > 0) {
      mainChildren.push(makeSectionHeading("Selected Projects", accentHex, isRtl));
      for (const proj of validProjects) {
        mainChildren.push(
          ...makeProjectParagraphs(proj, mainInnerTabStop, accentHex, isRtl)
        );
      }
    }

    if (validCerts.length > 0) {
      mainChildren.push(makeSectionHeading("Certifications", accentHex, isRtl));
      for (const cert of validCerts) {
        mainChildren.push(...makeCertParagraphs(cert, isRtl, mainInnerTabStop));
      }
    }

    if (validAwards.length > 0) {
      mainChildren.push(makeSectionHeading("Awards & Honors", accentHex, isRtl));
      for (const award of validAwards) {
        mainChildren.push(
          ...makeAwardParagraphs(award, mainInnerTabStop, isRtl)
        );
      }
    }

    if (mainChildren.length === 0) {
      mainChildren.push(new Paragraph({ children: [] }));
    }

    const sidebarCell = new TableCell({
      width: { size: sidebarWidth, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: accentHex, color: "auto" },
      margins: { top: 320, bottom: 320, left: 260, right: 260 },
      borders: NO_CELL_BORDERS,
      children: sidebarChildren,
    });

    const mainCell = new TableCell({
      width: { size: mainWidth, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: "FFFFFF", color: "auto" },
      margins: { top: 320, bottom: 320, left: 320, right: 200 },
      borders: NO_CELL_BORDERS,
      children: mainChildren,
    });

    children.push(
      new Table({
        width: { size: contentWidth, type: WidthType.DXA },
        columnWidths: isRtl
          ? [mainWidth, sidebarWidth]
          : [sidebarWidth, mainWidth],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: isRtl ? [mainCell, sidebarCell] : [sidebarCell, mainCell],
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 2. CREATIVE TEMPLATE (Full-Width Colored Banner + 2-Column Body)
  // =========================================================================
  else if (template === "creative") {
    const showAvatarSlot = Boolean(personal.showPhoto);
    const avatarCol = 1550;
    const textCol = showAvatarSlot ? contentWidth - avatarCol : contentWidth;

    const bannerTextParagraphs: Paragraph[] = [
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 40 },
        children: [
          makeRun(personal.fullName || "Your Full Name", {
            bold: true,
            size: 44,
            color: "FFFFFF",
            isRtl,
          }),
        ],
      }),
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 90 },
        children: [
          makeRun(personal.jobTitle || "Creative & Brand Professional", {
            bold: true,
            size: 22,
            color: "E2E8F0",
            isRtl,
          }),
        ],
      }),
    ];

    if (contactItems.length > 0) {
      bannerTextParagraphs.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 0 },
          children: [
            makeRun(contactItems.join("  ·  "), {
              size: 18,
              color: "F8FAFC",
              isRtl,
            }),
          ],
        })
      );
    }

    const bannerTextCell = new TableCell({
      width: { size: textCol, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.CENTER,
      shading: { type: ShadingType.CLEAR, fill: accentHex, color: "auto" },
      margins: { top: 280, bottom: 280, left: 320, right: 240 },
      borders: NO_CELL_BORDERS,
      children: bannerTextParagraphs,
    });

    if (!showAvatarSlot) {
      children.push(
        new Table({
          width: { size: contentWidth, type: WidthType.DXA },
          columnWidths: [contentWidth],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: [new TableRow({ cantSplit: true, children: [bannerTextCell] })],
        })
      );
    } else {
      const bannerAvatarCell = new TableCell({
        width: { size: avatarCol, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.CENTER,
        shading: { type: ShadingType.CLEAR, fill: accentHex, color: "auto" },
        margins: { top: 240, bottom: 240, left: 160, right: 280 },
        borders: NO_CELL_BORDERS,
        children: makePhotoOrAvatarBlock(wordImage, personal.fullName, {
          px: 80,
          align: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
          badgeFillHex: "FFFFFF",
          badgeTextHex: accentHex,
        }),
      });

      children.push(
        new Table({
          width: { size: contentWidth, type: WidthType.DXA },
          columnWidths: isRtl
            ? [avatarCol, textCol]
            : [textCol, avatarCol],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: isRtl
                ? [bannerAvatarCell, bannerTextCell]
                : [bannerTextCell, bannerAvatarCell],
            }),
          ],
        })
      );
    }

    if (summary.trim()) {
      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 180, after: 100, line: 276 },
          children: [
            makeRun(summary.trim(), {
              bold: false,
              size: 21,
              color: "334155",
              isRtl,
            }),
          ],
        })
      );
    } else {
      children.push(
        new Paragraph({ spacing: { before: 100, after: 0 }, children: [] })
      );
    }

    const leftWidth = 7054;
    const rightWidth = contentWidth - leftWidth;
    const leftTabStop = leftWidth - 260;

    const leftCol: Paragraph[] = [];
    if (validExp.length > 0) {
      leftCol.push(
        makeSectionHeading("Experience", accentHex, isRtl, { spaceBefore: 60 })
      );
      for (const exp of validExp) {
        leftCol.push(...makeExperienceParagraphs(exp, leftTabStop, isRtl));
      }
    }
    if (validProjects.length > 0) {
      leftCol.push(
        makeSectionHeading("Featured Work & Projects", accentHex, isRtl)
      );
      for (const proj of validProjects) {
        leftCol.push(
          ...makeProjectParagraphs(proj, leftTabStop, accentHex, isRtl)
        );
      }
    }
    if (leftCol.length === 0) leftCol.push(new Paragraph({ children: [] }));

    const rightCol: Paragraph[] = [];
    if (skills.length > 0) {
      rightCol.push(
        makeSectionHeading("Disciplines", accentHex, isRtl, { spaceBefore: 60 }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 60, line: 264 },
          children: [
            makeRun(skills.join(" · "), { size: 19, color: "334155", isRtl }),
          ],
        })
      );
    }
    if (validEdu.length > 0) {
      rightCol.push(makeSectionHeading("Education", accentHex, isRtl));
      for (const edu of validEdu) {
        rightCol.push(...makeEducationParagraphs(edu, isRtl));
      }
    }
    if (validAwards.length > 0) {
      rightCol.push(makeSectionHeading("Awards", accentHex, isRtl));
      for (const award of validAwards) {
        rightCol.push(...makeAwardParagraphs(award, rightWidth - 240, isRtl));
      }
    }
    if (validCerts.length > 0) {
      rightCol.push(makeSectionHeading("Certifications", accentHex, isRtl));
      for (const cert of validCerts) {
        rightCol.push(...makeCertParagraphs(cert, isRtl));
      }
    }
    if (languages.length > 0) {
      rightCol.push(
        makeSectionHeading("Languages", accentHex, isRtl),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 40 },
          children: [
            makeRun(languages.join(" · "), { size: 19, color: "334155", isRtl }),
          ],
        })
      );
    }
    if (rightCol.length === 0) rightCol.push(new Paragraph({ children: [] }));

    const leftCell = new TableCell({
      width: { size: leftWidth, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      margins: { top: 60, bottom: 60, left: 0, right: 260 },
      borders: NO_CELL_BORDERS,
      children: leftCol,
    });
    const rightCell = new TableCell({
      width: { size: rightWidth, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      margins: { top: 60, bottom: 60, left: 220, right: 0 },
      borders: NO_CELL_BORDERS,
      children: rightCol,
    });

    children.push(
      new Table({
        width: { size: contentWidth, type: WidthType.DXA },
        columnWidths: isRtl
          ? [rightWidth, leftWidth]
          : [leftWidth, rightWidth],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: isRtl ? [rightCell, leftCell] : [leftCell, rightCell],
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 3. SWISS GRID TEMPLATE (Asymmetric 2-Column Label | Content Grid)
  // =========================================================================
  else if (template === "swiss") {
    const showAvatarSlot = Boolean(personal.showPhoto);
    const leftHeadW = Math.round(contentWidth * 0.56);
    const rightHeadW = contentWidth - leftHeadW - (showAvatarSlot ? 1200 : 0);

    const headLeftCell = new TableCell({
      width: { size: leftHeadW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.CENTER,
      margins: { top: 20, bottom: 140, left: 0, right: 160 },
      borders: {
        top: NO_BORDER,
        left: NO_BORDER,
        right: NO_BORDER,
        bottom: { style: BorderStyle.SINGLE, size: 14, color: accentHex },
      },
      children: [
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 30 },
          children: [
            makeRun(personal.fullName || "Your Full Name", {
              bold: true,
              size: 40,
              color: "0F172A",
              isRtl,
            }),
          ],
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 0 },
          children: [
            makeRun(personal.jobTitle || "Target Professional Title", {
              bold: true,
              size: 21,
              color: "475569",
              isRtl,
            }),
          ],
        }),
      ],
    });

    const rightContactAlign = isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT;
    const headContactCell = new TableCell({
      width: { size: rightHeadW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.CENTER,
      margins: { top: 20, bottom: 140, left: 80, right: showAvatarSlot ? 160 : 0 },
      borders: {
        top: NO_BORDER,
        left: NO_BORDER,
        right: NO_BORDER,
        bottom: { style: BorderStyle.SINGLE, size: 14, color: accentHex },
      },
      children:
        contactItems.length > 0
          ? contactItems.slice(0, 5).map(
              (item) =>
                new Paragraph({
                  bidirectional: isRtl || undefined,
                  alignment: rightContactAlign,
                  spacing: { before: 0, after: 18 },
                  children: [
                    makeRun(item, { size: 17, color: "475569", isRtl }),
                  ],
                })
            )
          : [new Paragraph({ children: [] })],
    });

    const headerCells = [headLeftCell, headContactCell];
    const headerWidths = [leftHeadW, rightHeadW];

    if (showAvatarSlot) {
      const avatarW = 1200;
      headerWidths.push(avatarW);
      headerCells.push(
        new TableCell({
          width: { size: avatarW, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          margins: { top: 20, bottom: 140, left: 0, right: 0 },
          borders: {
            top: NO_BORDER,
            left: NO_BORDER,
            right: NO_BORDER,
            bottom: { style: BorderStyle.SINGLE, size: 14, color: accentHex },
          },
          children: makePhotoOrAvatarBlock(wordImage, personal.fullName, {
            px: 58,
            align: rightContactAlign,
            badgeFillHex: accentHex,
            badgeTextHex: "FFFFFF",
          }),
        })
      );
    }

    children.push(
      new Table({
        width: { size: contentWidth, type: WidthType.DXA },
        columnWidths: isRtl ? [...headerWidths].reverse() : headerWidths,
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: isRtl ? [...headerCells].reverse() : headerCells,
          }),
        ],
      })
    );

    const labelColW = 2250;
    const bodyColW = contentWidth - labelColW;
    const bodyTabStop = bodyColW - 140;
    const swissRows: TableRow[] = [];

    const addSwissRow = (
      label: string,
      contentParagraphs: Paragraph[],
      hasBottomBorder = true
    ) => {
      if (contentParagraphs.length === 0) return;
      const borderBottom = hasBottomBorder
        ? { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" }
        : NO_BORDER;

      const labelCell = new TableCell({
        width: { size: labelColW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.TOP,
        margins: { top: 140, bottom: 140, left: 0, right: 160 },
        borders: {
          top: NO_BORDER,
          left: NO_BORDER,
          right: NO_BORDER,
          bottom: borderBottom,
        },
        children: [
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            keepNext: true,
            spacing: { before: 10, after: 0 },
            children: [
              makeRun(label.toUpperCase(), {
                bold: true,
                size: 17,
                color: accentHex,
                isRtl,
              }),
            ],
          }),
        ],
      });

      const bodyCell = new TableCell({
        width: { size: bodyColW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.TOP,
        margins: { top: 140, bottom: 140, left: 120, right: 0 },
        borders: {
          top: NO_BORDER,
          left: NO_BORDER,
          right: NO_BORDER,
          bottom: borderBottom,
        },
        children: contentParagraphs,
      });

      swissRows.push(
        new TableRow({
          children: isRtl ? [bodyCell, labelCell] : [labelCell, bodyCell],
        })
      );
    };

    if (summary.trim()) {
      addSwissRow("Summary", [
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 0, line: 268 },
          children: [makeRun(summary.trim(), { size: 20, color: "334155", isRtl })],
        }),
      ]);
    }

    if (validExp.length > 0) {
      const expParas: Paragraph[] = [];
      for (const exp of validExp) {
        expParas.push(
          ...makeExperienceParagraphs(exp, bodyTabStop, isRtl, { compact: true })
        );
      }
      addSwissRow("Experience", expParas);
    }

    if (validProjects.length > 0) {
      const projParas: Paragraph[] = [];
      for (const proj of validProjects) {
        projParas.push(
          ...makeProjectParagraphs(proj, bodyTabStop, accentHex, isRtl)
        );
      }
      addSwissRow("Projects", projParas);
    }

    if (validEdu.length > 0) {
      const eduParas: Paragraph[] = [];
      for (const edu of validEdu) {
        eduParas.push(
          ...makeEducationParagraphs(edu, isRtl, { tabStopTwips: bodyTabStop })
        );
      }
      addSwissRow("Education", eduParas);
    }

    if (validCerts.length > 0) {
      const certParas: Paragraph[] = [];
      for (const cert of validCerts) {
        certParas.push(...makeCertParagraphs(cert, isRtl, bodyTabStop));
      }
      addSwissRow("Certifications", certParas);
    }

    if (validAwards.length > 0) {
      const awardParas: Paragraph[] = [];
      for (const award of validAwards) {
        awardParas.push(...makeAwardParagraphs(award, bodyTabStop, isRtl));
      }
      addSwissRow("Awards", awardParas);
    }

    if (skills.length > 0 || languages.length > 0) {
      const capParas: Paragraph[] = [];
      if (skills.length > 0) {
        capParas.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 40, line: 264 },
            children: [
              makeRun(skills.join(" · "), { size: 19, color: "334155", isRtl }),
            ],
          })
        );
      }
      if (languages.length > 0) {
        capParas.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 10, after: 0 },
            children: [
              makeRun(`Languages: ${languages.join(" · ")}`, {
                size: 18,
                color: "64748B",
                isRtl,
              }),
            ],
          })
        );
      }
      addSwissRow("Capabilities", capParas, false);
    }

    if (swissRows.length > 0) {
      children.push(
        new Table({
          width: { size: contentWidth, type: WidthType.DXA },
          columnWidths: isRtl ? [bodyColW, labelColW] : [labelColW, bodyColW],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: swissRows,
        })
      );
    }
  }

  // =========================================================================
  // 4. EDITORIAL (CLASSIC) TEMPLATE (Serif Header + 2-Col Footer Grid)
  // =========================================================================
  else if (template === "classic") {
    children.push(
      makeStandardHeader(cv, contactItems, wordImage, accentHex, contentWidth, isRtl, {
        nameFont: "Georgia",
        nameSize: 46,
        borderColor: accentHex,
        borderSize: 10,
        softBgHex: softBgHex,
      })
    );

    if (summary.trim()) {
      children.push(
        makeSectionHeading("Professional Summary", accentHex, isRtl, {
          noBorder: true,
          spaceBefore: 180,
          spaceAfter: 50,
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 80, line: 272 },
          children: [
            makeRun(summary.trim(), { size: 20, color: "334155", isRtl }),
          ],
        })
      );
    }

    if (validExp.length > 0) {
      children.push(makeSectionHeading("Experience", accentHex, isRtl));
      for (const exp of validExp) {
        children.push(...makeExperienceParagraphs(exp, contentWidth, isRtl));
      }
    }

    if (validProjects.length > 0) {
      children.push(
        makeSectionHeading("Projects & Publications", accentHex, isRtl)
      );
      for (const proj of validProjects) {
        children.push(
          ...makeProjectParagraphs(proj, contentWidth, accentHex, isRtl)
        );
      }
    }

    // 2-column Education & Skills
    if (validEdu.length > 0 || skills.length > 0 || languages.length > 0) {
      const halfW = Math.floor(contentWidth / 2);
      const otherHalfW = contentWidth - halfW;

      const eduCol: Paragraph[] = [
        makeSectionHeading("Education", accentHex, isRtl, { spaceBefore: 120 }),
      ];
      for (const edu of validEdu) {
        eduCol.push(...makeEducationParagraphs(edu, isRtl));
      }

      const skillCol: Paragraph[] = [
        makeSectionHeading("Skills & Languages", accentHex, isRtl, {
          spaceBefore: 120,
        }),
      ];
      if (skills.length > 0) {
        skillCol.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 30, after: 50, line: 264 },
            children: [
              makeRun(skills.join(" · "), { size: 19, color: "334155", isRtl }),
            ],
          })
        );
      }
      if (languages.length > 0) {
        skillCol.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 20, after: 40 },
            children: [
              makeRun("Languages: ", {
                bold: true,
                size: 19,
                color: "0F172A",
                isRtl,
              }),
              makeRun(languages.join(" · "), {
                size: 19,
                color: "475569",
                isRtl,
              }),
            ],
          })
        );
      }

      const c1 = new TableCell({
        width: { size: halfW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.TOP,
        margins: { top: 40, bottom: 40, left: 0, right: 200 },
        borders: NO_CELL_BORDERS,
        children: validEdu.length > 0 ? eduCol : [new Paragraph({ children: [] })],
      });
      const c2 = new TableCell({
        width: { size: otherHalfW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.TOP,
        margins: { top: 40, bottom: 40, left: 200, right: 0 },
        borders: NO_CELL_BORDERS,
        children:
          skills.length > 0 || languages.length > 0
            ? skillCol
            : [new Paragraph({ children: [] })],
      });

      children.push(
        new Table({
          width: { size: contentWidth, type: WidthType.DXA },
          columnWidths: isRtl ? [otherHalfW, halfW] : [halfW, otherHalfW],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: isRtl ? [c2, c1] : [c1, c2],
            }),
          ],
        })
      );
    }

    if (validCerts.length > 0 || validAwards.length > 0) {
      const halfW = Math.floor(contentWidth / 2);
      const otherHalfW = contentWidth - halfW;

      const certCol: Paragraph[] =
        validCerts.length > 0
          ? [
              makeSectionHeading("Certifications", accentHex, isRtl, {
                spaceBefore: 120,
              }),
              ...validCerts.flatMap((c) => makeCertParagraphs(c, isRtl)),
            ]
          : [new Paragraph({ children: [] })];

      const awardCol: Paragraph[] =
        validAwards.length > 0
          ? [
              makeSectionHeading("Awards & Honors", accentHex, isRtl, {
                spaceBefore: 120,
              }),
              ...validAwards.flatMap((a) =>
                makeAwardParagraphs(a, otherHalfW - 200, isRtl)
              ),
            ]
          : [new Paragraph({ children: [] })];

      const c1 = new TableCell({
        width: { size: halfW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.TOP,
        margins: { top: 40, bottom: 40, left: 0, right: 200 },
        borders: NO_CELL_BORDERS,
        children: certCol,
      });
      const c2 = new TableCell({
        width: { size: otherHalfW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.TOP,
        margins: { top: 40, bottom: 40, left: 200, right: 0 },
        borders: NO_CELL_BORDERS,
        children: awardCol,
      });

      children.push(
        new Table({
          width: { size: contentWidth, type: WidthType.DXA },
          columnWidths: isRtl ? [otherHalfW, halfW] : [halfW, otherHalfW],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: isRtl ? [c2, c1] : [c1, c2],
            }),
          ],
        })
      );
    }
  }

  // =========================================================================
  // 5. ACADEMIC / GRADUATE TEMPLATE (Education & Skills First)
  // =========================================================================
  else if (template === "academic") {
    children.push(
      makeStandardHeader(cv, contactItems, wordImage, accentHex, contentWidth, isRtl, {
        nameSize: 40,
        borderColor: "CBD5E1",
        borderSize: 8,
      })
    );

    if (summary.trim()) {
      children.push(
        makeSectionHeading("Objective & Profile", accentHex, isRtl, {
          noBorder: true,
          spaceBefore: 160,
          spaceAfter: 40,
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 60, line: 268 },
          children: [
            makeRun(summary.trim(), { size: 20, color: "334155", isRtl }),
          ],
        })
      );
    }

    if (validEdu.length > 0) {
      children.push(makeSectionHeading("Education", accentHex, isRtl));
      for (const edu of validEdu) {
        children.push(
          ...makeEducationParagraphs(edu, isRtl, { tabStopTwips: contentWidth })
        );
      }
    }

    if (skills.length > 0 || languages.length > 0) {
      children.push(
        makeSectionHeading("Technical Skills & Languages", accentHex, isRtl)
      );
      if (skills.length > 0) {
        children.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 20, after: 40, line: 264 },
            children: [
              makeRun("Skills: ", { bold: true, size: 20, color: "0F172A", isRtl }),
              makeRun(skills.join(" · "), { size: 20, color: "334155", isRtl }),
            ],
          })
        );
      }
      if (languages.length > 0) {
        children.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 10, after: 40 },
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

    if (validExp.length > 0) {
      children.push(
        makeSectionHeading("Internships & Experience", accentHex, isRtl)
      );
      for (const exp of validExp) {
        children.push(...makeExperienceParagraphs(exp, contentWidth, isRtl));
      }
    }

    if (validProjects.length > 0) {
      children.push(
        makeSectionHeading("Academic & Personal Projects", accentHex, isRtl)
      );
      for (const proj of validProjects) {
        children.push(
          ...makeProjectParagraphs(proj, contentWidth, accentHex, isRtl)
        );
      }
    }

    if (validCerts.length > 0 || validAwards.length > 0) {
      const halfW = Math.floor(contentWidth / 2);
      const otherHalfW = contentWidth - halfW;

      const c1 = new TableCell({
        width: { size: halfW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.TOP,
        margins: { top: 40, bottom: 40, left: 0, right: 200 },
        borders: NO_CELL_BORDERS,
        children:
          validCerts.length > 0
            ? [
                makeSectionHeading("Certifications", accentHex, isRtl, {
                  spaceBefore: 120,
                }),
                ...validCerts.flatMap((c) => makeCertParagraphs(c, isRtl)),
              ]
            : [new Paragraph({ children: [] })],
      });

      const c2 = new TableCell({
        width: { size: otherHalfW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.TOP,
        margins: { top: 40, bottom: 40, left: 200, right: 0 },
        borders: NO_CELL_BORDERS,
        children:
          validAwards.length > 0
            ? [
                makeSectionHeading("Honors & Awards", accentHex, isRtl, {
                  spaceBefore: 120,
                }),
                ...validAwards.flatMap((a) =>
                  makeAwardParagraphs(a, otherHalfW - 200, isRtl)
                ),
              ]
            : [new Paragraph({ children: [] })],
      });

      children.push(
        new Table({
          width: { size: contentWidth, type: WidthType.DXA },
          columnWidths: isRtl ? [otherHalfW, halfW] : [halfW, otherHalfW],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: isRtl ? [c2, c1] : [c1, c2],
            }),
          ],
        })
      );
    }
  }

  // =========================================================================
  // 6. EXECUTIVE TEMPLATE (Default: Header + Summary + 2-Column Split w/ Rail)
  // =========================================================================
  else {
    children.push(
      makeStandardHeader(cv, contactItems, wordImage, accentHex, contentWidth, isRtl, {
        nameSize: 42,
        borderColor: "CBD5E1",
        borderSize: 8,
      })
    );

    if (summary.trim()) {
      children.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 160, after: 120, line: 270 },
          children: [
            makeRun(summary.trim(), { size: 20, color: "334155", isRtl }),
          ],
        })
      );
    } else {
      children.push(
        new Paragraph({ spacing: { before: 80, after: 0 }, children: [] })
      );
    }

    const mainColW = 7006; // ~66.5%
    const railColW = contentWidth - mainColW; // ~33.5%
    const mainTabStop = mainColW - 240;

    const mainParas: Paragraph[] = [];
    if (validExp.length > 0) {
      mainParas.push(
        makeSectionHeading("Work Experience", accentHex, isRtl, {
          spaceBefore: 40,
        })
      );
      for (const exp of validExp) {
        mainParas.push(...makeExperienceParagraphs(exp, mainTabStop, isRtl));
      }
    }
    if (validProjects.length > 0) {
      mainParas.push(makeSectionHeading("Selected Projects", accentHex, isRtl));
      for (const proj of validProjects) {
        mainParas.push(
          ...makeProjectParagraphs(proj, mainTabStop, accentHex, isRtl)
        );
      }
    }
    if (validAwards.length > 0) {
      mainParas.push(makeSectionHeading("Awards & Honors", accentHex, isRtl));
      for (const award of validAwards) {
        mainParas.push(...makeAwardParagraphs(award, mainTabStop, isRtl));
      }
    }
    if (mainParas.length === 0) mainParas.push(new Paragraph({ children: [] }));

    const railParas: Paragraph[] = [];
    if (skills.length > 0) {
      railParas.push(
        makeSectionHeading("Core Skills", accentHex, isRtl, { spaceBefore: 40 })
      );
      for (const skill of skills) {
        railParas.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 15, after: 25 },
            children: [makeRun(skill, { size: 19, color: "334155", isRtl })],
          })
        );
      }
    }
    if (validEdu.length > 0) {
      railParas.push(makeSectionHeading("Education", accentHex, isRtl));
      for (const edu of validEdu) {
        railParas.push(...makeEducationParagraphs(edu, isRtl));
      }
    }
    if (validCerts.length > 0) {
      railParas.push(makeSectionHeading("Certifications", accentHex, isRtl));
      for (const cert of validCerts) {
        railParas.push(...makeCertParagraphs(cert, isRtl));
      }
    }
    if (languages.length > 0) {
      railParas.push(makeSectionHeading("Languages", accentHex, isRtl));
      for (const lang of languages) {
        railParas.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 15, after: 25 },
            children: [makeRun(lang, { size: 19, color: "334155", isRtl })],
          })
        );
      }
    }
    if (railParas.length === 0) railParas.push(new Paragraph({ children: [] }));

    const railDivider = {
      style: BorderStyle.SINGLE,
      size: 4,
      color: "E2E8F0",
    } as const;

    const mainCell = new TableCell({
      width: { size: mainColW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      margins: {
        top: 40,
        bottom: 40,
        left: isRtl ? 240 : 0,
        right: isRtl ? 0 : 240,
      },
      borders: NO_CELL_BORDERS,
      children: mainParas,
    });

    const railCell = new TableCell({
      width: { size: railColW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      margins: {
        top: 40,
        bottom: 40,
        left: isRtl ? 0 : 240,
        right: isRtl ? 240 : 0,
      },
      borders: {
        top: NO_BORDER,
        bottom: NO_BORDER,
        left: isRtl ? NO_BORDER : railDivider,
        right: isRtl ? railDivider : NO_BORDER,
      },
      children: railParas,
    });

    children.push(
      new Table({
        width: { size: contentWidth, type: WidthType.DXA },
        columnWidths: isRtl ? [railColW, mainColW] : [mainColW, railColW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: isRtl ? [railCell, mainCell] : [mainCell, railCell],
          }),
        ],
      })
    );
  }

  const doc = new Document({
    creator: personal.fullName || "FolioCV",
    title: `${personal.fullName || "Resume"} — CV`,
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 210mm
              height: 16838, // A4 297mm
            },
            margin: {
              top: margin,
              bottom: margin,
              left: margin,
              right: margin,
            },
          },
        },
        children,
      },
    ],
  });

  return doc;
}

export async function downloadCVAsWord(
  cv: CVData,
  options: {
    template?: TemplateId;
    accent: AccentColorId;
    direction?: TextDirection;
  }
): Promise<string> {
  const doc = await buildCVWordDocument(cv, options);
  const blob = await Packer.toBlob(doc);
  const filename = buildSafeFilename(cv.personal.fullName, "docx");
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
