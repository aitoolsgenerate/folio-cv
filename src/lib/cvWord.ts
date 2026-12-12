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

type PortraitShape =
  | "circle-white"
  | "circle-gold"
  | "rounded-gold"
  | "rect-white";

const A4_WIDTH_TWIPS = 11906;
const A4_HEIGHT_TWIPS = 16838;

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

function darkenWordHex(hex: string, factor = 0.65): string {
  const clean = stripHash(hex);
  if (clean.length !== 6) return clean;
  const r = Math.max(
    0,
    Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor))
  );
  const g = Math.max(
    0,
    Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor))
  );
  const b = Math.max(
    0,
    Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor))
  );
  return [r, g, b]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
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

async function renderShapedPortraitPng(
  url: string,
  shape: PortraitShape,
  ringColorHex: string
): Promise<Uint8Array | null> {
  if (typeof document === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(url)) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      try {
        const isRect = shape === "rect-white" || shape === "rounded-gold";
        const width = 280;
        const height = isRect ? 340 : 280;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }

        const natW = img.naturalWidth || width;
        const natH = img.naturalHeight || height;
        const targetRatio = width / height;
        const srcRatio = natW / natH;
        let sx = 0;
        let sy = 0;
        let sw = natW;
        let sh = natH;
        if (srcRatio > targetRatio) {
          sw = natH * targetRatio;
          sx = (natW - sw) / 2;
        } else {
          sh = natW / targetRatio;
          sy = (natH - sh) / 2;
        }

        if (shape === "circle-white" || shape === "circle-gold") {
          const cx = width / 2;
          const cy = height / 2;
          const ringWidth = shape === "circle-gold" ? 16 : 12;
          const outerR = width / 2 - 2;
          const innerR = outerR - ringWidth;

          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
          ctx.restore();

          ctx.beginPath();
          ctx.arc(cx, cy, outerR - ringWidth / 2, 0, Math.PI * 2);
          ctx.strokeStyle =
            shape === "circle-gold" ? `#${stripHash(ringColorHex)}` : "#FFFFFF";
          ctx.lineWidth = ringWidth;
          ctx.stroke();
        } else if (shape === "rounded-gold") {
          const pad = 8;
          const r = 24;
          const rw = width - pad * 2;
          const rh = height - pad * 2;

          ctx.save();
          ctx.beginPath();
          ctx.roundRect(pad, pad, rw, rh, r);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(img, sx, sy, sw, sh, pad, pad, rw, rh);
          ctx.restore();

          ctx.beginPath();
          ctx.roundRect(pad, pad, rw, rh, r);
          ctx.strokeStyle = `#${stripHash(ringColorHex)}`;
          ctx.lineWidth = 8;
          ctx.stroke();
        } else {
          // rect-white
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          const pad = 10;
          ctx.drawImage(
            img,
            sx,
            sy,
            sw,
            sh,
            pad,
            pad,
            width - pad * 2,
            height - pad * 2
          );
          ctx.strokeStyle = "#CBD5E1";
          ctx.lineWidth = 2;
          ctx.strokeRect(1, 1, width - 2, height - 2);
        }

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

async function drawCanvasBannerPng(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): Promise<Uint8Array | null> {
  if (typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    draw(ctx, width, height);
    return await new Promise((resolve) => {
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
    });
  } catch {
    return null;
  }
}

async function loadImageForWord(
  photoUrl: string,
  shape: PortraitShape,
  ringColorHex = "E8C37A"
): Promise<LoadedWordImage | null> {
  if (!photoUrl || !photoUrl.trim()) return null;

  const shapedPng = await renderShapedPortraitPng(photoUrl, shape, ringColorHex);
  if (shapedPng && shapedPng.length > 8) {
    return { data: shapedPng, type: "png" };
  }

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
    size: options.size ?? 20,
    color: options.color ?? "334155",
    font: options.font ?? "Calibri",
    rightToLeft: options.isRtl || undefined,
  });
}

function makeInitialsBadgeTable(
  fullName: string,
  fillHex: string,
  textHex: string,
  borderHex = "FFFFFF",
  sizeTwips = 1300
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
              top: { style: BorderStyle.SINGLE, size: 10, color: borderHex },
              bottom: { style: BorderStyle.SINGLE, size: 10, color: borderHex },
              left: { style: BorderStyle.SINGLE, size: 10, color: borderHex },
              right: { style: BorderStyle.SINGLE, size: 10, color: borderHex },
            },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  makeRun(getInitials(fullName), {
                    bold: true,
                    size: 36,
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
    widthPx: number;
    heightPx: number;
    align: (typeof AlignmentType)[keyof typeof AlignmentType];
    badgeFillHex: string;
    badgeTextHex: string;
    badgeBorderHex?: string;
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
              width: options.widthPx,
              height: options.heightPx,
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
      options.badgeBorderHex ?? "FFFFFF",
      Math.round(options.widthPx * 14)
    ),
  ];
}

function makeRibbonBanner(
  title: string,
  widthTwips: number,
  bgHex: string,
  textHex: string,
  capHex: string | null,
  isRtl: boolean,
  spaceBefore = 160
): Table {
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const capW = capHex ? 220 : 0;
  const mainW = widthTwips - capW;

  const titleCell = new TableCell({
    width: { size: mainW, type: WidthType.DXA },
    verticalAlign: VerticalAlignTable.CENTER,
    shading: { type: ShadingType.CLEAR, fill: bgHex, color: "auto" },
    margins: { top: 80, bottom: 80, left: 160, right: 160 },
    borders: NO_CELL_BORDERS,
    children: [
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        keepNext: true,
        spacing: { before: 0, after: 0 },
        children: [
          makeRun(title, {
            bold: true,
            size: 22,
            color: textHex,
            isRtl,
          }),
        ],
      }),
    ],
  });

  const cells = capHex
    ? isRtl
      ? [
          new TableCell({
            width: { size: capW, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: capHex, color: "auto" },
            borders: NO_CELL_BORDERS,
            children: [new Paragraph({ children: [] })],
          }),
          titleCell,
        ]
      : [
          titleCell,
          new TableCell({
            width: { size: capW, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: capHex, color: "auto" },
            borders: NO_CELL_BORDERS,
            children: [new Paragraph({ children: [] })],
          }),
        ]
    : [titleCell];

  return new Table({
    width: { size: widthTwips, type: WidthType.DXA },
    columnWidths: capHex
      ? isRtl
        ? [capW, mainW]
        : [mainW, capW]
      : [mainW],
    layout: TableLayoutType.FIXED,
    borders: NO_TABLE_BORDERS,
    rows: [new TableRow({ cantSplit: true, children: cells })],
  });
}

function makeColonPairParagraph(
  label: string,
  value: string | undefined,
  labelColor: string,
  valueColor: string,
  tabStopTwips: number,
  isRtl: boolean
): Paragraph | null {
  if (!value || !value.trim()) return null;
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  return new Paragraph({
    bidirectional: isRtl || undefined,
    alignment: align,
    spacing: { before: 20, after: 28 },
    tabStops: [
      {
        type: isRtl ? TabStopType.RIGHT : TabStopType.LEFT,
        position: tabStopTwips,
      },
    ],
    children: [
      makeRun(label, { bold: true, size: 19, color: labelColor, isRtl }),
      makeRun(`\t:   ${value.trim()}`, {
        size: 19,
        color: valueColor,
        isRtl,
      }),
    ],
  });
}

function makeExpList(
  exp: CVData["experience"][number],
  tabStopTwips: number,
  isRtl: boolean,
  colors: {
    title: string;
    meta: string;
    body: string;
  }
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
      spacing: { before: 100, after: 20 },
      tabStops: dateRange
        ? [
            {
              type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
              position: tabStopTwips,
            },
          ]
        : undefined,
      children: [
        makeRun(exp.role || "Role", {
          bold: true,
          size: 20,
          color: colors.title,
          isRtl,
        }),
        ...(dateRange
          ? [makeRun(`\t${dateRange}`, { size: 17, color: colors.meta, isRtl })]
          : []),
      ],
    }),
  ];

  const meta = [exp.company, exp.location].filter(Boolean).join(" · ");
  if (meta) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        keepNext: true,
        spacing: { before: 0, after: 35 },
        children: [
          makeRun(meta, { bold: true, size: 18, color: colors.meta, isRtl }),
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
        spacing: { before: 8, after: 28, line: 250 },
        children: [
          makeRun(bullet.trim(), { size: 18, color: colors.body, isRtl }),
        ],
      })
    );
  }

  return list;
}

function makeEduList(
  edu: CVData["education"][number],
  tabStopTwips: number,
  isRtl: boolean,
  colors: { title: string; meta: string }
): Paragraph[] {
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const list: Paragraph[] = [
    new Paragraph({
      bidirectional: isRtl || undefined,
      alignment: align,
      keepNext: true,
      spacing: { before: 90, after: 15 },
      tabStops: edu.year
        ? [
            {
              type: isRtl ? TabStopType.LEFT : TabStopType.RIGHT,
              position: tabStopTwips,
            },
          ]
        : undefined,
      children: [
        makeRun(edu.degree || "Degree", {
          bold: true,
          size: 19,
          color: colors.title,
          isRtl,
        }),
        ...(edu.year
          ? [makeRun(`\t${edu.year}`, { size: 17, color: colors.meta, isRtl })]
          : []),
      ],
    }),
  ];
  const sub = [edu.institution, edu.location, edu.details]
    .filter(Boolean)
    .join(" · ");
  if (sub) {
    list.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 45 },
        children: [makeRun(sub, { size: 18, color: colors.meta, isRtl })],
      })
    );
  }
  return list;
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
  const template: TemplateId = options.template ?? "emerald-split";
  const isRtl = options.direction === "rtl";
  const isOriginal = options.accent === "original";
  const paletteHex = stripHash(ACCENT_COLORS[options.accent].hex);
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

  const {
    personal,
    summary,
    experience,
    education,
    skills,
    languages,
    hobbies = [],
    references = [],
    biodata,
    certifications,
    projects,
    awards,
    socialLinks,
  } = cv;

  const extraSocialItems = (socialLinks ?? [])
    .filter((s) => s.url.trim())
    .map((s) => (s.platform.trim() ? `${s.platform}: ${s.url}` : s.url));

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
  const validRefs = (references ?? []).filter((r) => r.name.trim());
  const validHobbies = (hobbies ?? []).filter((h) => h.trim());

  const showPhoto = Boolean(personal.showPhoto);

  let pageBgHex: string | undefined;
  let children: Array<Paragraph | Table> = [];

  // =========================================================================
  // 0. SIMPLE CLEAN — Crisp Classic White Single-Column CV (Optional Photo)
  // =========================================================================
  if (template === "simple-classic") {
    const ink = isOriginal ? "0F172A" : paletteHex;
    const bodyW = A4_WIDTH_TWIPS - 1720;
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "rect-white")
        : null;

    const contactLine = [
      personal.phone,
      personal.email,
      personal.location,
      personal.linkedin,
      personal.website,
      ...extraSocialItems,
    ]
      .filter(Boolean)
      .join("   ·   ");

    const photoCellW = showPhoto ? 2100 : 0;
    const infoCellW = bodyW - photoCellW;

    const headerInfoParagraphs: Paragraph[] = [
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 40 },
        children: [
          makeRun(personal.fullName || "Your Full Name", {
            bold: true,
            size: 48,
            color: ink,
            isRtl,
          }),
        ],
      }),
      ...(personal.jobTitle
        ? [
            new Paragraph({
              bidirectional: isRtl || undefined,
              alignment: align,
              spacing: { before: 0, after: 70 },
              children: [
                makeRun(personal.jobTitle, {
                  bold: true,
                  size: 22,
                  color: "334155",
                  isRtl,
                }),
              ],
            }),
          ]
        : []),
      ...(contactLine
        ? [
            new Paragraph({
              bidirectional: isRtl || undefined,
              alignment: align,
              spacing: { before: 20, after: 0, line: 240 },
              children: [
                makeRun(contactLine, {
                  size: 18,
                  color: "475569",
                  isRtl,
                }),
              ],
            }),
          ]
        : []),
    ];

    const simpleNodes: Array<Paragraph | Table> = [
      new Table({
        width: { size: bodyW, type: WidthType.DXA },
        columnWidths: showPhoto
          ? isRtl
            ? [photoCellW, infoCellW]
            : [infoCellW, photoCellW]
          : [bodyW],
        layout: TableLayoutType.FIXED,
        borders: {
          ...NO_TABLE_BORDERS,
          bottom: { style: BorderStyle.SINGLE, size: 16, color: ink },
        },
        rows: [
          new TableRow({
            cantSplit: true,
            children: showPhoto
              ? (() => {
                  const infoCell = new TableCell({
                    width: { size: infoCellW, type: WidthType.DXA },
                    verticalAlign: VerticalAlignTable.TOP,
                    margins: { top: 0, bottom: 180, left: 0, right: 160 },
                    borders: NO_CELL_BORDERS,
                    children: headerInfoParagraphs,
                  });
                  const picCell = new TableCell({
                    width: { size: photoCellW, type: WidthType.DXA },
                    verticalAlign: VerticalAlignTable.TOP,
                    margins: { top: 0, bottom: 180, left: 100, right: 0 },
                    borders: NO_CELL_BORDERS,
                    children: makePhotoOrAvatarBlock(wordImg, personal.fullName, {
                      widthPx: 98,
                      heightPx: 118,
                      align: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
                      badgeFillHex: ink,
                      badgeTextHex: "FFFFFF",
                    }),
                  });
                  return isRtl ? [picCell, infoCell] : [infoCell, picCell];
                })()
              : [
                  new TableCell({
                    width: { size: bodyW, type: WidthType.DXA },
                    verticalAlign: VerticalAlignTable.TOP,
                    margins: { top: 0, bottom: 180, left: 0, right: 0 },
                    borders: NO_CELL_BORDERS,
                    children: headerInfoParagraphs,
                  }),
                ],
          }),
        ],
      }),
    ];

    const addSimpleSectionHeading = (title: string) => {
      simpleNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 190, after: 65 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "CBD5E1" },
          },
          children: [
            makeRun(title.toUpperCase(), {
              bold: true,
              size: 20,
              color: ink,
              isRtl,
            }),
          ],
        })
      );
    };

    if (summary.trim()) {
      addSimpleSectionHeading("Professional Summary");
      simpleNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 70, line: 264 },
          children: [
            makeRun(summary.trim(), { size: 19, color: "334155", isRtl }),
          ],
        })
      );
    }

    if (validExp.length > 0) {
      addSimpleSectionHeading("Work Experience");
      for (const exp of validExp) {
        simpleNodes.push(
          ...makeExpList(exp, bodyW, isRtl, {
            title: "0F172A",
            meta: "475569",
            body: "334155",
          })
        );
      }
    }

    if (validEdu.length > 0) {
      addSimpleSectionHeading("Education");
      for (const edu of validEdu) {
        simpleNodes.push(
          ...makeEduList(edu, bodyW, isRtl, {
            title: "0F172A",
            meta: "475569",
          })
        );
      }
    }

    if (skills.length > 0 || languages.length > 0) {
      addSimpleSectionHeading("Skills & Languages");
      if (skills.length > 0) {
        simpleNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 20, after: 40, line: 256 },
            children: [
              makeRun("Skills: ", {
                bold: true,
                size: 19,
                color: "0F172A",
                isRtl,
              }),
              makeRun(skills.join(" · "), {
                size: 19,
                color: "334155",
                isRtl,
              }),
            ],
          })
        );
      }
      if (languages.length > 0) {
        simpleNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 10, after: 40 },
            children: [
              makeRun("Languages: ", {
                bold: true,
                size: 19,
                color: "0F172A",
                isRtl,
              }),
              makeRun(languages.join(" · "), {
                size: 19,
                color: "334155",
                isRtl,
              }),
            ],
          })
        );
      }
    }

    if (
      validProjects.length > 0 ||
      validCerts.length > 0 ||
      validAwards.length > 0
    ) {
      addSimpleSectionHeading("Projects, Certifications & Awards");
      for (const p of validProjects) {
        simpleNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 20, after: 25 },
            children: [
              makeRun(p.name, { bold: true, size: 19, color: "0F172A", isRtl }),
              ...(p.description
                ? [
                    makeRun(` — ${p.description}`, {
                      size: 19,
                      color: "334155",
                      isRtl,
                    }),
                  ]
                : []),
            ],
          })
        );
      }
      for (const c of validCerts) {
        simpleNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 20, after: 25 },
            children: [
              makeRun(c.name, { bold: true, size: 19, color: "0F172A", isRtl }),
              ...(c.issuer
                ? [
                    makeRun(` (${c.issuer})`, {
                      size: 18,
                      color: "475569",
                      isRtl,
                    }),
                  ]
                : []),
              ...(c.year
                ? [
                    makeRun(` · ${c.year}`, {
                      size: 18,
                      color: "475569",
                      isRtl,
                    }),
                  ]
                : []),
            ],
          })
        );
      }
      for (const a of validAwards) {
        simpleNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 20, after: 25 },
            children: [
              makeRun(a.title, { bold: true, size: 19, color: "0F172A", isRtl }),
              ...(a.issuer
                ? [
                    makeRun(` — ${a.issuer}`, {
                      size: 18,
                      color: "475569",
                      isRtl,
                    }),
                  ]
                : []),
            ],
          })
        );
      }
    }

    if (validHobbies.length > 0 || validRefs.length > 0) {
      addSimpleSectionHeading("Additional Details");
      if (validHobbies.length > 0) {
        simpleNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 20, after: 35 },
            children: [
              makeRun("Hobbies: ", {
                bold: true,
                size: 19,
                color: "0F172A",
                isRtl,
              }),
              makeRun(validHobbies.join(", "), {
                size: 19,
                color: "334155",
                isRtl,
              }),
            ],
          })
        );
      }
      for (const ref of validRefs) {
        simpleNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 15, after: 25 },
            children: [
              makeRun(`Reference — ${ref.name}`, {
                bold: true,
                size: 19,
                color: "0F172A",
                isRtl,
              }),
              makeRun(
                `${ref.title ? `, ${ref.title}` : ""}${
                  ref.contact ? ` (${ref.contact})` : ""
                }`,
                { size: 18, color: "334155", isRtl }
              ),
            ],
          })
        );
      }
    }

    children = [
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
                shading: { type: ShadingType.CLEAR, fill: "FFFFFF", color: "auto" },
                margins: { top: 680, bottom: 720, left: 860, right: 860 },
                borders: NO_CELL_BORDERS,
                children: simpleNodes,
              }),
            ],
          }),
        ],
      }),
    ];
  }

  // =========================================================================
  // 1. EMERALD SPLIT (Screenshot 57)
  // =========================================================================
  else if (template === "emerald-split") {
    const emerald = isOriginal ? "164A15" : paletteHex;
    const cream = "F2EFEA";
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "rect-white")
        : null;

    const leftW = 4500;
    const rightW = A4_WIDTH_TWIPS - leftW;
    const rightInnerW = rightW - 720;

    const topDarkStrip = await drawCanvasBannerPng(300, 38, (ctx, w, h) => {
      ctx.fillStyle = `#${cream}`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1A1A1A";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h * 0.45);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    });

    const leftNodes: Array<Paragraph | Table> = [];
    if (topDarkStrip) {
      leftNodes.push(
        new Paragraph({
          spacing: { before: 0, after: 100 },
          children: [
            new ImageRun({
              type: "png",
              data: topDarkStrip,
              transformation: { width: 250, height: 32 },
            }),
          ],
        })
      );
    }

    if (showPhoto) {
      leftNodes.push(
        ...makePhotoOrAvatarBlock(wordImg, personal.fullName, {
          widthPx: 132,
          heightPx: 160,
          align: AlignmentType.CENTER,
          badgeFillHex: emerald,
          badgeTextHex: "FFFFFF",
        }),
        new Paragraph({ spacing: { before: 0, after: 160 }, children: [] })
      );
    }

    if (summary.trim()) {
      leftNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 60, after: 60 },
          children: [
            makeRun("Career Objective", {
              bold: true,
              size: 23,
              color: "0F172A",
              isRtl,
            }),
          ],
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 140, line: 260 },
          children: [
            makeRun(summary.trim(), { size: 19, color: "334155", isRtl }),
          ],
        })
      );
    }

    if (skills.length > 0) {
      leftNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 60, after: 60 },
          children: [
            makeRun("Personal Skills", {
              bold: true,
              size: 23,
              color: "0F172A",
              isRtl,
            }),
          ],
        })
      );
      for (const s of skills) {
        leftNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 10, after: 25 },
            children: [makeRun(s, { size: 19, color: "1E293B", isRtl })],
          })
        );
      }
    }

    if (languages.length > 0) {
      leftNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 120, after: 40 },
          children: [
            makeRun("Languages", {
              bold: true,
              size: 22,
              color: "0F172A",
              isRtl,
            }),
          ],
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 100 },
          children: [
            makeRun(languages.join(" · "), {
              size: 19,
              color: "334155",
              isRtl,
            }),
          ],
        })
      );
    }

    leftNodes.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        keepNext: true,
        spacing: { before: 140, after: 60 },
        children: [
          makeRun("CONTACT", {
            bold: true,
            size: 23,
            color: "0F172A",
            isRtl,
          }),
        ],
      })
    );
    const contactRows = [
      personal.phone ? `Phone: ${personal.phone}` : "",
      personal.email ? `Email: ${personal.email}` : "",
      personal.location ? `Address: ${personal.location}` : "",
      personal.website || personal.linkedin
        ? [personal.website, personal.linkedin].filter(Boolean).join(" · ")
        : "",
      ...extraSocialItems,
    ].filter(Boolean);
    for (const c of contactRows) {
      leftNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 15, after: 35 },
          children: [makeRun(c, { size: 18, color: "1E293B", isRtl })],
        })
      );
    }

    const rightNodes: Array<Paragraph | Table> = [
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 240, after: 30 },
        children: [
          makeRun((personal.fullName || "Your Full Name").toUpperCase(), {
            bold: true,
            size: 48,
            color: "FFFFFF",
            isRtl,
          }),
        ],
      }),
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 220 },
        children: [
          makeRun(personal.jobTitle || "Target Professional Title", {
            bold: true,
            size: 22,
            color: "E2E8F0",
            isRtl,
          }),
        ],
      }),
    ];

    if (validEdu.length > 0) {
      rightNodes.push(
        makeRibbonBanner("Education", rightInnerW, cream, "0F172A", "1A1A1A", isRtl)
      );
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 40 }, children: [] })
      );
      for (const edu of validEdu) {
        rightNodes.push(
          ...makeEduList(edu, rightInnerW, isRtl, {
            title: "FFFFFF",
            meta: "E2E8F0",
          })
        );
      }
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 140 }, children: [] })
      );
    }

    if (validExp.length > 0) {
      rightNodes.push(
        makeRibbonBanner(
          "Experience",
          rightInnerW,
          cream,
          "0F172A",
          "1A1A1A",
          isRtl
        )
      );
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 40 }, children: [] })
      );
      for (const exp of validExp) {
        rightNodes.push(
          ...makeExpList(exp, rightInnerW, isRtl, {
            title: "FFFFFF",
            meta: "D1FAE5",
            body: "F8FAFC",
          })
        );
      }
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 140 }, children: [] })
      );
    }

    if (validProjects.length > 0 || validCerts.length > 0) {
      rightNodes.push(
        makeRibbonBanner(
          "Technical Skills & Projects",
          rightInnerW,
          cream,
          "0F172A",
          "1A1A1A",
          isRtl
        )
      );
      for (const p of validProjects) {
        rightNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 40, after: 25 },
            children: [
              makeRun(p.name, { bold: true, size: 19, color: "FFFFFF", isRtl }),
              ...(p.subtitle
                ? [makeRun(` — ${p.subtitle}`, { size: 19, color: "E2E8F0", isRtl })]
                : []),
            ],
          })
        );
      }
      for (const c of validCerts) {
        rightNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 35, after: 25 },
            children: [
              makeRun(c.name, { bold: true, size: 19, color: "FFFFFF", isRtl }),
              ...(c.issuer
                ? [makeRun(` (${c.issuer})`, { size: 18, color: "E2E8F0", isRtl })]
                : []),
            ],
          })
        );
      }
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 140 }, children: [] })
      );
    }

    if (validHobbies.length > 0) {
      rightNodes.push(
        makeRibbonBanner("HOBBIES", rightInnerW, cream, "0F172A", "1A1A1A", isRtl)
      );
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 40 }, children: [] })
      );
      for (const h of validHobbies) {
        rightNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 15, after: 25 },
            children: [makeRun(h, { size: 19, color: "FFFFFF", isRtl })],
          })
        );
      }
    }

    const leftCell = new TableCell({
      width: { size: leftW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: cream, color: "auto" },
      margins: { top: 240, bottom: 360, left: 320, right: 320 },
      borders: NO_CELL_BORDERS,
      children: leftNodes,
    });
    const rightCell = new TableCell({
      width: { size: rightW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: emerald, color: "auto" },
      margins: { top: 320, bottom: 360, left: 360, right: 360 },
      borders: NO_CELL_BORDERS,
      children: rightNodes,
    });

    children = [
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: isRtl ? [rightW, leftW] : [leftW, rightW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            height: { value: A4_HEIGHT_TWIPS, rule: "atLeast" },
            children: isRtl ? [rightCell, leftCell] : [leftCell, rightCell],
          }),
        ],
      }),
    ];
  }

  // =========================================================================
  // 2. NAVY EXECUTIVE (Screenshot 59)
  // =========================================================================
  else if (template === "navy-executive") {
    const navy = isOriginal ? "0B2256" : paletteHex;
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "circle-white", "FFFFFF")
        : null;

    const sideW = 4150;
    const mainW = A4_WIDTH_TWIPS - sideW;
    const mainTab = mainW - 680;

    const sideNodes: Array<Paragraph | Table> = [];
    if (showPhoto) {
      sideNodes.push(
        ...makePhotoOrAvatarBlock(wordImg, personal.fullName, {
          widthPx: 136,
          heightPx: 136,
          align: AlignmentType.CENTER,
          badgeFillHex: "FFFFFF",
          badgeTextHex: navy,
        }),
        new Paragraph({ spacing: { before: 0, after: 140 }, children: [] })
      );
    }

    const contacts = [
      personal.phone,
      personal.email,
      personal.location,
      personal.website,
      personal.linkedin,
      ...extraSocialItems,
    ].filter((c) => Boolean(c && c.trim()));
    for (const item of contacts) {
      sideNodes.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 20, after: 35 },
          children: [makeRun(item, { size: 18, color: "FFFFFF", isRtl })],
        })
      );
    }

    if (skills.length > 0) {
      sideNodes.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: true,
          spacing: { before: 200, after: 60 },
          children: [
            makeRun("SKILLS", {
              bold: true,
              size: 22,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        })
      );
      for (const s of skills) {
        sideNodes.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 15, after: 25 },
            children: [makeRun(s, { size: 19, color: "E2E8F0", isRtl })],
          })
        );
      }
    }

    if (languages.length > 0) {
      sideNodes.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: true,
          spacing: { before: 180, after: 60 },
          children: [
            makeRun("LANGUAGES", {
              bold: true,
              size: 22,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        })
      );
      for (const l of languages) {
        sideNodes.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 15, after: 25 },
            children: [makeRun(l, { size: 19, color: "E2E8F0", isRtl })],
          })
        );
      }
    }

    if (validRefs.length > 0) {
      sideNodes.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: true,
          spacing: { before: 180, after: 60 },
          children: [
            makeRun("REFERENCE", {
              bold: true,
              size: 22,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        })
      );
      for (const ref of validRefs) {
        sideNodes.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 20, after: 15 },
            children: [
              makeRun(ref.name.toUpperCase(), {
                bold: true,
                size: 19,
                color: "FFFFFF",
                isRtl,
              }),
            ],
          })
        );
        if (ref.title) {
          sideNodes.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 0, after: 15 },
              children: [
                makeRun(ref.title, { size: 17, color: "CBD5E1", isRtl }),
              ],
            })
          );
        }
        if (ref.contact) {
          sideNodes.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 0, after: 35 },
              children: [
                makeRun(ref.contact, { size: 17, color: "CBD5E1", isRtl }),
              ],
            })
          );
        }
      }
    }

    const mainNodes: Array<Paragraph | Table> = [
      // Full-width Navy Name Block inside right column
      new Table({
        width: { size: mainW, type: WidthType.DXA },
        columnWidths: [mainW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: mainW, type: WidthType.DXA },
                shading: { type: ShadingType.CLEAR, fill: navy, color: "auto" },
                margins: { top: 200, bottom: 200, left: 360, right: 360 },
                borders: NO_CELL_BORDERS,
                children: [
                  new Paragraph({
                    bidirectional: isRtl || undefined,
                    alignment: align,
                    spacing: { before: 0, after: 0 },
                    children: [
                      makeRun(
                        (personal.fullName || "Your Full Name").toUpperCase(),
                        { bold: true, size: 48, color: "FFFFFF", isRtl }
                      ),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new Paragraph({ spacing: { before: 0, after: 60 }, children: [] }),
      new Table({
        width: { size: mainW, type: WidthType.DXA },
        columnWidths: [mainW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: mainW, type: WidthType.DXA },
                shading: { type: ShadingType.CLEAR, fill: navy, color: "auto" },
                margins: { top: 70, bottom: 70, left: 360, right: 360 },
                borders: NO_CELL_BORDERS,
                children: [
                  new Paragraph({
                    bidirectional: isRtl || undefined,
                    alignment: align,
                    spacing: { before: 0, after: 0 },
                    children: [
                      makeRun(personal.jobTitle || "Your Designation", {
                        bold: true,
                        size: 20,
                        color: "FFFFFF",
                        isRtl,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    if (summary.trim()) {
      mainNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          indent: { left: 360, right: 360 },
          spacing: { before: 140, after: 140, line: 260 },
          children: [
            makeRun(summary.trim(), { size: 19, color: "334155", isRtl }),
          ],
        })
      );
    }

    const addNavySectionBar = (title: string) => {
      mainNodes.push(
        new Table({
          width: { size: mainW, type: WidthType.DXA },
          columnWidths: [mainW],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: mainW, type: WidthType.DXA },
                  shading: { type: ShadingType.CLEAR, fill: navy, color: "auto" },
                  margins: { top: 80, bottom: 80, left: 360, right: 360 },
                  borders: NO_CELL_BORDERS,
                  children: [
                    new Paragraph({
                      bidirectional: isRtl || undefined,
                      alignment: align,
                      keepNext: true,
                      spacing: { before: 0, after: 0 },
                      children: [
                        makeRun(title.toUpperCase(), {
                          bold: true,
                          size: 22,
                          color: "FFFFFF",
                          isRtl,
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );
    };

    if (validExp.length > 0) {
      addNavySectionBar("Work Experience");
      for (const exp of validExp) {
        mainNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            indent: { left: 360, right: 360 },
            spacing: { before: 80, after: 25 },
            children: [
              makeRun(
                `${exp.role}${exp.company ? ` — ${exp.company}` : ""}`,
                { bold: true, size: 20, color: "0F172A", isRtl }
              ),
            ],
          })
        );
        const meta = [
          exp.location,
          [exp.startDate, exp.current ? "Present" : exp.endDate]
            .filter(Boolean)
            .join(" – "),
        ]
          .filter(Boolean)
          .join(" || ");
        if (meta) {
          mainNodes.push(
            new Paragraph({
              bidirectional: isRtl || undefined,
              alignment: align,
              indent: { left: 360, right: 360 },
              spacing: { before: 0, after: 30 },
              children: [
                makeRun(meta, { bold: true, size: 18, color: "475569", isRtl }),
              ],
            })
          );
        }
        for (const b of exp.bullets.filter((x) => x.trim())) {
          mainNodes.push(
            new Paragraph({
              bidirectional: isRtl || undefined,
              alignment: align,
              bullet: { level: 0 },
              indent: { left: 540, right: 360 },
              spacing: { before: 10, after: 30 },
              children: [
                makeRun(b.trim(), { size: 18, color: "334155", isRtl }),
              ],
            })
          );
        }
      }
      mainNodes.push(
        new Paragraph({ spacing: { before: 0, after: 100 }, children: [] })
      );
    }

    if (validEdu.length > 0) {
      addNavySectionBar("Education");
      for (const edu of validEdu) {
        mainNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            indent: { left: 360, right: 360 },
            spacing: { before: 80, after: 15 },
            children: [
              makeRun(edu.institution.toUpperCase(), {
                bold: true,
                size: 19,
                color: "0F172A",
                isRtl,
              }),
            ],
          }),
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            indent: { left: 360, right: 360 },
            spacing: { before: 0, after: 45 },
            children: [
              makeRun(
                [edu.degree, edu.year, edu.details]
                  .filter(Boolean)
                  .join(" || "),
                { size: 18, color: "475569", isRtl }
              ),
            ],
          })
        );
      }
    }

    if (validProjects.length > 0 || validCerts.length > 0) {
      mainNodes.push(
        new Paragraph({ spacing: { before: 0, after: 80 }, children: [] })
      );
      addNavySectionBar("Projects & Credentials");
      for (const p of validProjects) {
        mainNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            indent: { left: 360, right: 360 },
            spacing: { before: 60, after: 30 },
            children: [
              makeRun(`${p.name}: `, {
                bold: true,
                size: 19,
                color: "0F172A",
                isRtl,
              }),
              makeRun(p.description, { size: 18, color: "334155", isRtl }),
            ],
          })
        );
      }
      for (const c of validCerts) {
        mainNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            indent: { left: 360, right: 360 },
            spacing: { before: 40, after: 30 },
            children: [
              makeRun(`${c.name} (${c.issuer})`, {
                size: 18,
                color: "334155",
                isRtl,
              }),
            ],
          })
        );
      }
    }

    const sideCell = new TableCell({
      width: { size: sideW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: navy, color: "auto" },
      margins: { top: 360, bottom: 360, left: 260, right: 260 },
      borders: NO_CELL_BORDERS,
      children: sideNodes,
    });
    const mainCell = new TableCell({
      width: { size: mainW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: "FFFFFF", color: "auto" },
      margins: { top: 320, bottom: 360, left: 0, right: 0 },
      borders: NO_CELL_BORDERS,
      children: mainNodes,
    });

    children = [
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: isRtl ? [mainW, sideW] : [sideW, mainW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            height: { value: A4_HEIGHT_TWIPS, rule: "atLeast" },
            children: isRtl ? [mainCell, sideCell] : [sideCell, mainCell],
          }),
        ],
      }),
    ];
  }

  // =========================================================================
  // 3. OBSIDIAN EMBER (Screenshot 61)
  // =========================================================================
  else if (template === "obsidian-ember") {
    const ember = isOriginal ? "B93A0A" : paletteHex;
    pageBgHex = "0A0A0A";
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "rect-white")
        : null;

    const photoW = 2400;
    const textW = A4_WIDTH_TWIPS - photoW;

    const headerTextParagraphs: Paragraph[] = [
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 30 },
        children: [
          makeRun((personal.fullName || "Your Full Name").toUpperCase(), {
            bold: true,
            size: 52,
            color: "FFFFFF",
            isRtl,
          }),
        ],
      }),
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 0 },
        children: [
          makeRun((personal.jobTitle || "Your Designation").toUpperCase(), {
            bold: true,
            size: 20,
            color: "E2E8F0",
            isRtl,
          }),
        ],
      }),
    ];

    const headerCells: TableCell[] = [
      new TableCell({
        width: { size: textW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.BOTTOM,
        shading: { type: ShadingType.CLEAR, fill: "0A0A0A", color: "auto" },
        margins: { top: 320, bottom: 180, left: 560, right: 200 },
        borders: NO_CELL_BORDERS,
        children: headerTextParagraphs,
      }),
    ];

    if (showPhoto) {
      headerCells.push(
        new TableCell({
          width: { size: photoW, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: { type: ShadingType.CLEAR, fill: "0A0A0A", color: "auto" },
          margins: { top: 240, bottom: 120, left: 120, right: 480 },
          borders: NO_CELL_BORDERS,
          children: makePhotoOrAvatarBlock(wordImg, personal.fullName, {
            widthPx: 122,
            heightPx: 146,
            align: AlignmentType.RIGHT,
            badgeFillHex: ember,
            badgeTextHex: "FFFFFF",
          }),
        })
      );
    }

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: showPhoto ? [textW, photoW] : [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: showPhoto
              ? headerCells
              : [
                  new TableCell({
                    width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: "0A0A0A",
                      color: "auto",
                    },
                    margins: { top: 320, bottom: 180, left: 560, right: 560 },
                    borders: NO_CELL_BORDERS,
                    children: headerTextParagraphs,
                  }),
                ],
          }),
        ],
      })
    );

    const contactStr = [personal.phone, personal.email, personal.location]
      .filter(Boolean)
      .join("   ·   ");

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
                shading: {
                  type: ShadingType.CLEAR,
                  fill: ember,
                  color: "auto",
                },
                margins: { top: 180, bottom: 180, left: 560, right: 560 },
                borders: NO_CELL_BORDERS,
                children: [
                  ...(summary.trim()
                    ? [
                        new Paragraph({
                          bidirectional: isRtl || undefined,
                          alignment: align,
                          spacing: { before: 0, after: 80, line: 256 },
                          children: [
                            makeRun(summary.trim(), {
                              size: 19,
                              color: "FFFFFF",
                              isRtl,
                            }),
                          ],
                        }),
                      ]
                    : []),
                  ...(contactStr
                    ? [
                        new Paragraph({
                          bidirectional: isRtl || undefined,
                          alignment: align,
                          spacing: { before: 0, after: 0 },
                          children: [
                            makeRun(contactStr, {
                              bold: true,
                              size: 18,
                              color: "FFFFFF",
                              isRtl,
                            }),
                          ],
                        }),
                      ]
                    : []),
                ],
              }),
            ],
          }),
        ],
      })
    );

    const bodyW = A4_WIDTH_TWIPS - 1120;
    const bodyNodes: Array<Paragraph | Table> = [];

    const addEmberHeader = (label: string) => {
      bodyNodes.push(
        new Paragraph({ spacing: { before: 140, after: 0 }, children: [] }),
        new Table({
          width: { size: bodyW, type: WidthType.DXA },
          columnWidths: [3400, bodyW - 3400],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: 3400, type: WidthType.DXA },
                  shading: {
                    type: ShadingType.CLEAR,
                    fill: ember,
                    color: "auto",
                  },
                  margins: { top: 60, bottom: 60, left: 160, right: 160 },
                  borders: {
                    top: NO_BORDER,
                    left: NO_BORDER,
                    right: NO_BORDER,
                    bottom: {
                      style: BorderStyle.SINGLE,
                      size: 12,
                      color: ember,
                    },
                  },
                  children: [
                    new Paragraph({
                      bidirectional: isRtl || undefined,
                      alignment: align,
                      keepNext: true,
                      spacing: { before: 0, after: 0 },
                      children: [
                        makeRun(label.toUpperCase(), {
                          bold: true,
                          size: 20,
                          color: "FFFFFF",
                          isRtl,
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: bodyW - 3400, type: WidthType.DXA },
                  shading: {
                    type: ShadingType.CLEAR,
                    fill: "0A0A0A",
                    color: "auto",
                  },
                  borders: {
                    top: NO_BORDER,
                    left: NO_BORDER,
                    right: NO_BORDER,
                    bottom: {
                      style: BorderStyle.SINGLE,
                      size: 12,
                      color: ember,
                    },
                  },
                  children: [new Paragraph({ children: [] })],
                }),
              ],
            }),
          ],
        })
      );
    };

    if (validExp.length > 0) {
      addEmberHeader("Work Experience");
      for (const exp of validExp) {
        const range = [exp.startDate, exp.current ? "Present" : exp.endDate]
          .filter(Boolean)
          .join(" – ");
        bodyNodes.push(
          new Table({
            width: { size: bodyW, type: WidthType.DXA },
            columnWidths: [2600, bodyW - 2600],
            layout: TableLayoutType.FIXED,
            borders: NO_TABLE_BORDERS,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 2600, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: "0A0A0A",
                      color: "auto",
                    },
                    margins: { top: 90, bottom: 40, left: 0, right: 120 },
                    borders: NO_CELL_BORDERS,
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 15 },
                        children: [
                          makeRun(exp.role.toUpperCase(), {
                            bold: true,
                            size: 18,
                            color: "FFFFFF",
                            isRtl,
                          }),
                        ],
                      }),
                      new Paragraph({
                        spacing: { before: 0, after: 0 },
                        children: [
                          makeRun(range, {
                            size: 17,
                            color: "CBD5E1",
                            isRtl,
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: bodyW - 2600, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: "0A0A0A",
                      color: "auto",
                    },
                    margins: { top: 90, bottom: 40, left: 80, right: 0 },
                    borders: NO_CELL_BORDERS,
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 25 },
                        children: [
                          makeRun(
                            [exp.company, exp.location]
                              .filter(Boolean)
                              .join(" · ")
                              .toUpperCase(),
                            { bold: true, size: 19, color: "FFFFFF", isRtl }
                          ),
                        ],
                      }),
                      ...exp.bullets
                        .filter((b) => b.trim())
                        .map(
                          (b) =>
                            new Paragraph({
                              bullet: { level: 0 },
                              spacing: { before: 8, after: 20 },
                              children: [
                                makeRun(b.trim(), {
                                  size: 18,
                                  color: "E2E8F0",
                                  isRtl,
                                }),
                              ],
                            })
                        ),
                    ],
                  }),
                ],
              }),
            ],
          })
        );
      }
    }

    if (validEdu.length > 0) {
      addEmberHeader("Education");
      for (const edu of validEdu) {
        bodyNodes.push(
          new Table({
            width: { size: bodyW, type: WidthType.DXA },
            columnWidths: [2600, bodyW - 2600],
            layout: TableLayoutType.FIXED,
            borders: NO_TABLE_BORDERS,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 2600, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: "0A0A0A",
                      color: "auto",
                    },
                    margins: { top: 80, bottom: 30, left: 0, right: 120 },
                    borders: NO_CELL_BORDERS,
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 10 },
                        children: [
                          makeRun(edu.institution.toUpperCase(), {
                            bold: true,
                            size: 18,
                            color: "FFFFFF",
                            isRtl,
                          }),
                        ],
                      }),
                      new Paragraph({
                        spacing: { before: 0, after: 0 },
                        children: [
                          makeRun(edu.year, {
                            size: 17,
                            color: "CBD5E1",
                            isRtl,
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: bodyW - 2600, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: "0A0A0A",
                      color: "auto",
                    },
                    margins: { top: 80, bottom: 30, left: 80, right: 0 },
                    borders: NO_CELL_BORDERS,
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 15 },
                        children: [
                          makeRun(edu.degree.toUpperCase(), {
                            bold: true,
                            size: 19,
                            color: "FFFFFF",
                            isRtl,
                          }),
                        ],
                      }),
                      ...(edu.details
                        ? [
                            new Paragraph({
                              spacing: { before: 0, after: 0 },
                              children: [
                                makeRun(edu.details, {
                                  size: 18,
                                  color: "CBD5E1",
                                  isRtl,
                                }),
                              ],
                            }),
                          ]
                        : []),
                    ],
                  }),
                ],
              }),
            ],
          })
        );
      }
    }

    if (skills.length > 0) {
      addEmberHeader("Core Capabilities");
      bodyNodes.push(
        new Paragraph({
          spacing: { before: 70, after: 40 },
          children: [
            makeRun(skills.join("  ·  "), {
              size: 19,
              color: "F8FAFC",
              isRtl,
            }),
          ],
        })
      );
    }

    if (validRefs.length > 0) {
      addEmberHeader("Reference");
      for (const ref of validRefs) {
        bodyNodes.push(
          new Paragraph({
            spacing: { before: 70, after: 30 },
            children: [
              makeRun(
                `${ref.name.toUpperCase()}${ref.title ? `, ${ref.title}` : ""}${ref.contact ? ` · ${ref.contact}` : ""}`,
                { size: 18, color: "E2E8F0", isRtl }
              ),
            ],
          })
        );
      }
    }

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
                shading: {
                  type: ShadingType.CLEAR,
                  fill: "0A0A0A",
                  color: "auto",
                },
                margins: { top: 120, bottom: 360, left: 560, right: 560 },
                borders: NO_CELL_BORDERS,
                children: bodyNodes,
              }),
            ],
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 4. AZURE CORPORATE (Screenshot 64)
  // =========================================================================
  else if (template === "azure-corporate") {
    const deepNavy = isOriginal ? "0B2B63" : darkenWordHex(paletteHex, 0.62);
    const azure = isOriginal ? "0070C0" : paletteHex;
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "circle-white", "FFFFFF")
        : null;

    const sideW = 3900;
    const mainW = A4_WIDTH_TWIPS - sideW;

    const headerLogoW = showPhoto ? 2400 : 0;
    const headerTextW = A4_WIDTH_TWIPS - headerLogoW;

    const headerCells: TableCell[] = [];
    if (showPhoto) {
      headerCells.push(
        new TableCell({
          width: { size: headerLogoW, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          shading: { type: ShadingType.CLEAR, fill: deepNavy, color: "auto" },
          margins: { top: 180, bottom: 180, left: 380, right: 120 },
          borders: NO_CELL_BORDERS,
          children: makePhotoOrAvatarBlock(wordImg, personal.fullName, {
            widthPx: 118,
            heightPx: 118,
            align: AlignmentType.CENTER,
            badgeFillHex: azure,
            badgeTextHex: "FFFFFF",
          }),
        })
      );
    }

    headerCells.push(
      new TableCell({
        width: { size: headerTextW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.CENTER,
        shading: { type: ShadingType.CLEAR, fill: deepNavy, color: "auto" },
        margins: { top: 200, bottom: 200, left: 320, right: 380 },
        borders: NO_CELL_BORDERS,
        children: [
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 20 },
            children: [
              makeRun(personal.fullName || "Your Full Name", {
                bold: true,
                size: 46,
                color: "FFFFFF",
                isRtl,
              }),
            ],
          }),
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 50 },
            children: [
              makeRun(
                (personal.jobTitle || "Computer Software Developer").toUpperCase(),
                { bold: true, size: 19, color: "DBEAFE", isRtl }
              ),
            ],
          }),
          new Paragraph({
            alignment: align,
            spacing: { before: 0, after: 0 },
            children: [
              makeRun("★  ★  ★  ★  ★  ★  ★  ★  ★  ★  ★  ★", {
                bold: true,
                size: 20,
                color: "F59E0B",
              }),
            ],
          }),
        ],
      })
    );

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: showPhoto
          ? [headerLogoW, headerTextW]
          : [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [new TableRow({ cantSplit: true, children: headerCells })],
      })
    );

    const railNodes: Paragraph[] = [];
    const addAzureHeading = (title: string) => {
      railNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 140, after: 50 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "FFFFFF" },
          },
          children: [
            makeRun(title.toUpperCase(), {
              bold: true,
              size: 20,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        })
      );
    };

    if (summary.trim()) {
      addAzureHeading("About Me");
      railNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 60, line: 252 },
          children: [
            makeRun(summary.trim(), { size: 18, color: "FFFFFF", isRtl }),
          ],
        })
      );
    }

    addAzureHeading("Contact");
    for (const item of [
      personal.phone,
      personal.email,
      personal.location,
      personal.website,
      ...extraSocialItems,
    ].filter(Boolean)) {
      railNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 12, after: 28 },
          children: [makeRun(item, { size: 18, color: "FFFFFF", isRtl })],
        })
      );
    }

    if (skills.length > 0) {
      addAzureHeading("Key Skills");
      for (const s of skills) {
        railNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 12, after: 22 },
            children: [makeRun(s, { size: 18, color: "FFFFFF", isRtl })],
          })
        );
      }
    }

    if (validRefs.length > 0) {
      addAzureHeading("Reference");
      for (const ref of validRefs) {
        railNodes.push(
          new Paragraph({
            spacing: { before: 20, after: 10 },
            children: [
              makeRun(ref.name.toUpperCase(), {
                bold: true,
                size: 18,
                color: "FFFFFF",
                isRtl,
              }),
            ],
          }),
          ...(ref.title
            ? [
                new Paragraph({
                  spacing: { before: 0, after: 10 },
                  children: [
                    makeRun(ref.title, { size: 17, color: "E0F2FE", isRtl }),
                  ],
                }),
              ]
            : []),
          ...(ref.contact
            ? [
                new Paragraph({
                  spacing: { before: 0, after: 25 },
                  children: [
                    makeRun(ref.contact, { size: 17, color: "E0F2FE", isRtl }),
                  ],
                }),
              ]
            : [])
        );
      }
    }

    const mainNodes: Paragraph[] = [];
    const mainTab = mainW - 680;
    const addMainHeading = (label: string) => {
      mainNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 150, after: 60 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 10, color: "0F172A" },
          },
          children: [
            makeRun(label.toUpperCase(), {
              bold: true,
              size: 21,
              color: "0F172A",
              isRtl,
            }),
          ],
        })
      );
    };

    if (validExp.length > 0) {
      addMainHeading("Work Experience");
      for (const exp of validExp) {
        mainNodes.push(
          ...makeExpList(exp, mainTab, isRtl, {
            title: "0F172A",
            meta: "475569",
            body: "334155",
          })
        );
      }
    }
    if (validEdu.length > 0) {
      addMainHeading("Education");
      for (const edu of validEdu) {
        mainNodes.push(
          ...makeEduList(edu, mainTab, isRtl, {
            title: "0F172A",
            meta: "475569",
          })
        );
      }
    }
    if (validCerts.length > 0 || languages.length > 0) {
      addMainHeading("Credentials & Languages");
      for (const c of validCerts) {
        mainNodes.push(
          new Paragraph({
            spacing: { before: 30, after: 20 },
            children: [
              makeRun(`${c.name} (${c.issuer})`, {
                size: 18,
                color: "334155",
                isRtl,
              }),
            ],
          })
        );
      }
      if (languages.length > 0) {
        mainNodes.push(
          new Paragraph({
            spacing: { before: 30, after: 20 },
            children: [
              makeRun(`Languages: ${languages.join(" · ")}`, {
                size: 18,
                color: "334155",
                isRtl,
              }),
            ],
          })
        );
      }
    }
    if (validHobbies.length > 0) {
      addMainHeading("Hobbies");
      mainNodes.push(
        new Paragraph({
          spacing: { before: 40, after: 40 },
          children: [
            makeRun(validHobbies.join("   ·   "), {
              size: 19,
              color: "334155",
              isRtl,
            }),
          ],
        })
      );
    }

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: isRtl ? [mainW, sideW] : [sideW, mainW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            height: { value: 13800, rule: "atLeast" },
            children: [
              new TableCell({
                width: { size: sideW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                shading: {
                  type: ShadingType.CLEAR,
                  fill: azure,
                  color: "auto",
                },
                margins: { top: 240, bottom: 320, left: 280, right: 280 },
                borders: NO_CELL_BORDERS,
                children: railNodes,
              }),
              new TableCell({
                width: { size: mainW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                shading: {
                  type: ShadingType.CLEAR,
                  fill: "FFFFFF",
                  color: "auto",
                },
                margins: { top: 220, bottom: 320, left: 340, right: 340 },
                borders: NO_CELL_BORDERS,
                children: mainNodes,
              }),
            ],
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 5. MONOCHROME ORGANIC BLOB (Screenshot 63)
  // =========================================================================
  else if (template === "monochrome-blob") {
    const ink = isOriginal ? "0F0F0F" : paletteHex;
    const pillBg = "D8DADF";
    const cardBg = "E4E5E7";
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "circle-white", "FFFFFF")
        : null;

    const topWavePng = await drawCanvasBannerPng(900, 72, (ctx, w, h) => {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `#${ink}`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(310, 0);
      ctx.bezierCurveTo(260, 40, 180, 68, 0, h);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(w - 190, 0);
      ctx.bezierCurveTo(w - 140, 35, w - 70, 60, w, h);
      ctx.closePath();
      ctx.fill();
    });

    if (topWavePng) {
      children.push(
        new Paragraph({
          spacing: { before: 0, after: 40 },
          children: [
            new ImageRun({
              type: "png",
              data: topWavePng,
              transformation: { width: 794, height: 64 },
            }),
          ],
        })
      );
    }

    const headW = A4_WIDTH_TWIPS - 1120;
    const avatarW = showPhoto ? 2400 : 0;
    const cardW = headW - avatarW;
    const contactLines = [
      personal.phone ? `Phone: ${personal.phone}` : "",
      personal.email ? `Email: ${personal.email}` : "",
      personal.location ? `Address: ${personal.location}` : "",
    ].filter(Boolean);

    const headCells: TableCell[] = [];
    if (showPhoto) {
      headCells.push(
        new TableCell({
          width: { size: avatarW, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          margins: { top: 40, bottom: 40, left: 0, right: 180 },
          borders: NO_CELL_BORDERS,
          children: makePhotoOrAvatarBlock(wordImg, personal.fullName, {
            widthPx: 126,
            heightPx: 126,
            align: AlignmentType.CENTER,
            badgeFillHex: ink,
            badgeTextHex: "FFFFFF",
          }),
        })
      );
    }
    headCells.push(
      new TableCell({
        width: { size: cardW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.CENTER,
        shading: { type: ShadingType.CLEAR, fill: cardBg, color: "auto" },
        margins: { top: 200, bottom: 200, left: 260, right: 260 },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
          left: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
          right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
        },
        children: [
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 20 },
            children: [
              makeRun((personal.fullName || "Your Full Name").toUpperCase(), {
                bold: true,
                size: 42,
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
              makeRun(personal.jobTitle || "Graphic Designer", {
                bold: true,
                size: 21,
                color: "334155",
                isRtl,
              }),
            ],
          }),
          ...contactLines.map(
            (line) =>
              new Paragraph({
                bidirectional: isRtl || undefined,
                alignment: align,
                spacing: { before: 10, after: 20 },
                children: [
                  makeRun(line, { size: 18, color: "1E293B", isRtl }),
                ],
              })
          ),
        ],
      })
    );

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [560, ...(showPhoto ? [avatarW, cardW] : [cardW]), 560],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 560, type: WidthType.DXA },
                borders: NO_CELL_BORDERS,
                children: [new Paragraph({ children: [] })],
              }),
              ...headCells,
              new TableCell({
                width: { size: 560, type: WidthType.DXA },
                borders: NO_CELL_BORDERS,
                children: [new Paragraph({ children: [] })],
              }),
            ],
          }),
        ],
      })
    );

    const leftW = 3600;
    const rightW = headW - leftW;
    const leftNodes: Array<Paragraph | Table> = [];
    const rightNodes: Array<Paragraph | Table> = [];

    const addPill = (arr: Array<Paragraph | Table>, label: string, w: number) => {
      arr.push(
        new Paragraph({ spacing: { before: 140, after: 0 }, children: [] }),
        makeRibbonBanner(label, w, pillBg, "0F172A", null, isRtl),
        new Paragraph({ spacing: { before: 0, after: 40 }, children: [] })
      );
    };

    if (skills.length > 0) {
      addPill(leftNodes, "Personal Skills", leftW - 180);
      for (const s of skills) {
        leftNodes.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { before: 10, after: 22 },
            children: [makeRun(s, { size: 18, color: "1E293B", isRtl })],
          })
        );
      }
    }
    if (validHobbies.length > 0) {
      addPill(leftNodes, "HOBBIES", leftW - 180);
      for (const h of validHobbies) {
        leftNodes.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { before: 10, after: 22 },
            children: [makeRun(h, { size: 18, color: "1E293B", isRtl })],
          })
        );
      }
    }
    if (languages.length > 0) {
      addPill(leftNodes, "Languages", leftW - 180);
      for (const l of languages) {
        leftNodes.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { before: 10, after: 22 },
            children: [makeRun(l, { size: 18, color: "1E293B", isRtl })],
          })
        );
      }
    }

    if (summary.trim()) {
      addPill(rightNodes, "Career Objective", rightW - 220);
      rightNodes.push(
        new Paragraph({
          spacing: { before: 20, after: 60, line: 256 },
          children: [
            makeRun(summary.trim(), { size: 19, color: "334155", isRtl }),
          ],
        })
      );
    }
    if (validEdu.length > 0) {
      addPill(rightNodes, "Education", rightW - 220);
      for (const edu of validEdu) {
        rightNodes.push(
          ...makeEduList(edu, rightW - 240, isRtl, {
            title: "0F172A",
            meta: "475569",
          })
        );
      }
    }
    if (validExp.length > 0) {
      addPill(rightNodes, "Experience", rightW - 220);
      for (const exp of validExp) {
        rightNodes.push(
          ...makeExpList(exp, rightW - 240, isRtl, {
            title: "0F172A",
            meta: "475569",
            body: "334155",
          })
        );
      }
    }

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [560, leftW, rightW, 560],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 560, type: WidthType.DXA },
                borders: NO_CELL_BORDERS,
                children: [new Paragraph({ children: [] })],
              }),
              new TableCell({
                width: { size: leftW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                margins: { top: 60, bottom: 200, left: 0, right: 180 },
                borders: NO_CELL_BORDERS,
                children: leftNodes.length
                  ? leftNodes
                  : [new Paragraph({ children: [] })],
              }),
              new TableCell({
                width: { size: rightW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                margins: { top: 60, bottom: 200, left: 220, right: 0 },
                borders: NO_CELL_BORDERS,
                children: rightNodes.length
                  ? rightNodes
                  : [new Paragraph({ children: [] })],
              }),
              new TableCell({
                width: { size: 560, type: WidthType.DXA },
                borders: NO_CELL_BORDERS,
                children: [new Paragraph({ children: [] })],
              }),
            ],
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 5B. TEAL DIAGONAL & RIBBONS — Warm Ivory Left + Deep Teal Right Ribbons
  // =========================================================================
  else if (template === "teal-ribbon") {
    const teal = isOriginal ? "0F4C5C" : paletteHex;
    const deepTeal = isOriginal ? "09303A" : darkenWordHex(paletteHex, 0.65);
    const ivory = "F8F6F2";
    const gold = "E6C27A";

    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "circle-gold", gold)
        : null;

    const leftW = 4350;
    const rightW = A4_WIDTH_TWIPS - leftW;
    const rightInnerW = rightW - 720;

    const topDiagBanner = await drawCanvasBannerPng(300, 48, (ctx, w, h) => {
      ctx.fillStyle = `#${ivory}`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `#${deepTeal}`;
      ctx.beginPath();
      if (isRtl) {
        ctx.moveTo(0, h * 0.42);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h);
        ctx.lineTo(0, 0);
      } else {
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h * 0.42);
        ctx.lineTo(0, h);
      }
      ctx.closePath();
      ctx.fill();
    });

    const leftNodes: Array<Paragraph | Table> = [];
    if (topDiagBanner) {
      leftNodes.push(
        new Paragraph({
          spacing: { before: 0, after: 100 },
          children: [
            new ImageRun({
              type: "png",
              data: topDiagBanner,
              transformation: { width: 250, height: 40 },
            }),
          ],
        })
      );
    }

    if (showPhoto) {
      leftNodes.push(
        ...makePhotoOrAvatarBlock(wordImg, personal.fullName, {
          widthPx: 132,
          heightPx: 132,
          align: AlignmentType.CENTER,
          badgeFillHex: teal,
          badgeTextHex: "FFFFFF",
          badgeBorderHex: gold,
        }),
        new Paragraph({ spacing: { before: 0, after: 150 }, children: [] })
      );
    }

    const addIvoryHeading = (title: string) => {
      leftNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 120, after: 55 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 10, color: teal },
          },
          children: [
            makeRun(title.toUpperCase(), {
              bold: true,
              size: 21,
              color: deepTeal,
              isRtl,
            }),
          ],
        })
      );
    };

    if (summary.trim()) {
      addIvoryHeading("Career Profile");
      leftNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 110, line: 256 },
          children: [
            makeRun(summary.trim(), { size: 19, color: "334155", isRtl }),
          ],
        })
      );
    }

    if (skills.length > 0) {
      addIvoryHeading("Core Skills");
      for (const s of skills) {
        leftNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 10, after: 24 },
            children: [makeRun(s, { size: 19, color: "1E293B", isRtl })],
          })
        );
      }
    }

    if (languages.length > 0) {
      addIvoryHeading("Languages");
      leftNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 15, after: 90 },
          children: [
            makeRun(languages.join(" · "), {
              size: 19,
              color: "334155",
              isRtl,
            }),
          ],
        })
      );
    }

    addIvoryHeading("Contact");
    const tealContacts = [
      personal.phone ? `Phone: ${personal.phone}` : "",
      personal.email ? `Email: ${personal.email}` : "",
      personal.location ? `Address: ${personal.location}` : "",
      personal.website || personal.linkedin
        ? [personal.website, personal.linkedin].filter(Boolean).join(" · ")
        : "",
      ...extraSocialItems,
    ].filter(Boolean);
    for (const c of tealContacts) {
      leftNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 12, after: 30 },
          children: [makeRun(c, { size: 18, color: "1E293B", isRtl })],
        })
      );
    }

    const rightNodes: Array<Paragraph | Table> = [
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 180, after: 30 },
        children: [
          makeRun((personal.fullName || "Your Full Name").toUpperCase(), {
            bold: true,
            size: 48,
            color: "FFFFFF",
            isRtl,
          }),
        ],
      }),
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 180 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 6, color: "94A3B8" },
        },
        children: [
          makeRun(personal.jobTitle || "Target Professional Title", {
            bold: true,
            size: 22,
            color: gold,
            isRtl,
          }),
        ],
      }),
    ];

    if (validExp.length > 0) {
      rightNodes.push(
        makeRibbonBanner(
          "Work Experience",
          rightInnerW,
          ivory,
          "0F172A",
          gold,
          isRtl
        ),
        new Paragraph({ spacing: { before: 0, after: 40 }, children: [] })
      );
      for (const exp of validExp) {
        rightNodes.push(
          ...makeExpList(exp, rightInnerW, isRtl, {
            title: "FFFFFF",
            meta: gold,
            body: "F8FAFC",
          })
        );
      }
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 130 }, children: [] })
      );
    }

    if (validEdu.length > 0) {
      rightNodes.push(
        makeRibbonBanner("Education", rightInnerW, ivory, "0F172A", gold, isRtl),
        new Paragraph({ spacing: { before: 0, after: 40 }, children: [] })
      );
      for (const edu of validEdu) {
        rightNodes.push(
          ...makeEduList(edu, rightInnerW, isRtl, {
            title: "FFFFFF",
            meta: "E2E8F0",
          })
        );
      }
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 130 }, children: [] })
      );
    }

    if (validProjects.length > 0 || validCerts.length > 0) {
      rightNodes.push(
        makeRibbonBanner(
          "Projects & Certifications",
          rightInnerW,
          ivory,
          "0F172A",
          gold,
          isRtl
        ),
        new Paragraph({ spacing: { before: 0, after: 30 }, children: [] })
      );
      for (const p of validProjects) {
        rightNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 25, after: 25 },
            children: [
              makeRun(p.name, { bold: true, size: 19, color: "FFFFFF", isRtl }),
              ...(p.subtitle
                ? [makeRun(` — ${p.subtitle}`, { size: 18, color: "E2E8F0", isRtl })]
                : []),
            ],
          })
        );
      }
      for (const c of validCerts) {
        rightNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 25, after: 25 },
            children: [
              makeRun(c.name, { bold: true, size: 19, color: "FFFFFF", isRtl }),
              ...(c.issuer
                ? [makeRun(` (${c.issuer})`, { size: 18, color: "E2E8F0", isRtl })]
                : []),
            ],
          })
        );
      }
      rightNodes.push(
        new Paragraph({ spacing: { before: 0, after: 120 }, children: [] })
      );
    }

    if (validHobbies.length > 0) {
      rightNodes.push(
        makeRibbonBanner("Hobbies", rightInnerW, ivory, "0F172A", gold, isRtl),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 70, after: 40 },
          children: [
            makeRun(validHobbies.join("   ·   "), {
              size: 19,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        })
      );
    }

    const leftCell = new TableCell({
      width: { size: leftW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: ivory, color: "auto" },
      margins: { top: 220, bottom: 360, left: 300, right: 300 },
      borders: NO_CELL_BORDERS,
      children: leftNodes,
    });
    const rightCell = new TableCell({
      width: { size: rightW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: teal, color: "auto" },
      margins: { top: 300, bottom: 360, left: 360, right: 360 },
      borders: NO_CELL_BORDERS,
      children: rightNodes,
    });

    children = [
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: isRtl ? [rightW, leftW] : [leftW, rightW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            height: { value: A4_HEIGHT_TWIPS, rule: "atLeast" },
            children: isRtl ? [rightCell, leftCell] : [leftCell, rightCell],
          }),
        ],
      }),
    ];
  }

  // =========================================================================
  // 5C. PLUM & GOLD — Royal Plum Hero Header + Gold Bar + Soft 2-Col Body
  // =========================================================================
  else if (template === "plum-banner") {
    const plum = isOriginal ? "3B1742" : paletteHex;
    const gold = "D4A359";
    const softRailBg = isOriginal
      ? "FAF7FB"
      : stripHash(ACCENT_COLORS[options.accent].softBg);
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "circle-gold", gold)
        : null;

    const heroPhotoW = showPhoto ? 2400 : 0;
    const heroTextW = A4_WIDTH_TWIPS - heroPhotoW;
    const contactLine = [personal.phone, personal.email, personal.location]
      .filter(Boolean)
      .join("   ·   ");

    const heroTextCell = new TableCell({
      width: { size: heroTextW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.CENTER,
      shading: { type: ShadingType.CLEAR, fill: plum, color: "auto" },
      margins: { top: 280, bottom: 260, left: 560, right: 260 },
      borders: NO_CELL_BORDERS,
      children: [
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 30 },
          children: [
            makeRun((personal.fullName || "Your Full Name").toUpperCase(), {
              bold: true,
              size: 48,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        }),
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 0, after: 80 },
          children: [
            makeRun(personal.jobTitle || "Target Professional Title", {
              bold: true,
              size: 22,
              color: gold,
              isRtl,
            }),
          ],
        }),
        ...(contactLine
          ? [
              new Paragraph({
                bidirectional: isRtl || undefined,
                alignment: align,
                spacing: { before: 20, after: 0 },
                children: [
                  makeRun(contactLine, {
                    size: 18,
                    color: "F8FAFC",
                    isRtl,
                  }),
                ],
              }),
            ]
          : []),
      ],
    });

    const heroRowCells: TableCell[] = showPhoto
      ? (() => {
          const heroPhotoCell = new TableCell({
            width: { size: heroPhotoW, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.CENTER,
            shading: { type: ShadingType.CLEAR, fill: plum, color: "auto" },
            margins: { top: 200, bottom: 200, left: 120, right: 480 },
            borders: NO_CELL_BORDERS,
            children: makePhotoOrAvatarBlock(wordImg, personal.fullName, {
              widthPx: 122,
              heightPx: 122,
              align: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
              badgeFillHex: plum,
              badgeTextHex: gold,
              badgeBorderHex: gold,
            }),
          });
          return isRtl
            ? [heroPhotoCell, heroTextCell]
            : [heroTextCell, heroPhotoCell];
        })()
      : [heroTextCell];

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: showPhoto
          ? isRtl
            ? [heroPhotoW, heroTextW]
            : [heroTextW, heroPhotoW]
          : [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: {
          ...NO_TABLE_BORDERS,
          bottom: { style: BorderStyle.SINGLE, size: 36, color: gold },
        },
        rows: [new TableRow({ cantSplit: true, children: heroRowCells })],
      })
    );

    const railW = 3900;
    const gapW = 360;
    const mainW = A4_WIDTH_TWIPS - 1040 - railW - gapW;

    const railNodes: Paragraph[] = [];
    const addRailHeading = (title: string) => {
      railNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 120, after: 55 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 10, color: gold },
          },
          children: [
            makeRun(title.toUpperCase(), {
              bold: true,
              size: 20,
              color: plum,
              isRtl,
            }),
          ],
        })
      );
    };

    if (summary.trim()) {
      addRailHeading("About Me");
      railNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 20, after: 90, line: 256 },
          children: [
            makeRun(summary.trim(), { size: 18, color: "334155", isRtl }),
          ],
        })
      );
    }

    if (skills.length > 0) {
      addRailHeading("Key Skills");
      for (const s of skills) {
        railNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 10, after: 22 },
            children: [makeRun(s, { size: 18, color: "1E293B", isRtl })],
          })
        );
      }
    }

    if (languages.length > 0) {
      addRailHeading("Languages");
      railNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 15, after: 70 },
          children: [
            makeRun(languages.join(" · "), {
              size: 18,
              color: "334155",
              isRtl,
            }),
          ],
        })
      );
    }

    if (validHobbies.length > 0) {
      addRailHeading("Hobbies");
      railNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          spacing: { before: 15, after: 60 },
          children: [
            makeRun(validHobbies.join(" · "), {
              size: 18,
              color: "334155",
              isRtl,
            }),
          ],
        })
      );
    }

    const mainNodes: Paragraph[] = [];
    const addMainHeading = (title: string) => {
      mainNodes.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 140, after: 60 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 12, color: plum },
          },
          children: [
            makeRun(title.toUpperCase(), {
              bold: true,
              size: 21,
              color: plum,
              isRtl,
            }),
          ],
        })
      );
    };

    if (validExp.length > 0) {
      addMainHeading("Work Experience");
      for (const exp of validExp) {
        mainNodes.push(
          ...makeExpList(exp, mainW - 120, isRtl, {
            title: "0F172A",
            meta: plum,
            body: "334155",
          })
        );
      }
    }

    if (validEdu.length > 0) {
      addMainHeading("Education");
      for (const edu of validEdu) {
        mainNodes.push(
          ...makeEduList(edu, mainW - 120, isRtl, {
            title: "0F172A",
            meta: "475569",
          })
        );
      }
    }

    if (validProjects.length > 0 || validCerts.length > 0) {
      addMainHeading("Projects & Credentials");
      for (const p of validProjects) {
        mainNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 20, after: 25 },
            children: [
              makeRun(`${p.name}: `, {
                bold: true,
                size: 18,
                color: "0F172A",
                isRtl,
              }),
              makeRun(p.description, { size: 18, color: "334155", isRtl }),
            ],
          })
        );
      }
      for (const c of validCerts) {
        mainNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            bullet: { level: 0 },
            spacing: { before: 20, after: 25 },
            children: [
              makeRun(c.name, {
                bold: true,
                size: 18,
                color: "0F172A",
                isRtl,
              }),
              ...(c.issuer
                ? [makeRun(` (${c.issuer})`, { size: 18, color: "475569", isRtl })]
                : []),
            ],
          })
        );
      }
    }

    if (validRefs.length > 0) {
      addMainHeading("Reference");
      for (const ref of validRefs) {
        mainNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 30, after: 25 },
            children: [
              makeRun(ref.name, {
                bold: true,
                size: 18,
                color: "0F172A",
                isRtl,
              }),
              makeRun(
                `${ref.title ? ` — ${ref.title}` : ""}${
                  ref.contact ? ` · ${ref.contact}` : ""
                }`,
                { size: 18, color: "334155", isRtl }
              ),
            ],
          })
        );
      }
    }

    const railCell = new TableCell({
      width: { size: railW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      shading: { type: ShadingType.CLEAR, fill: softRailBg, color: "auto" },
      margins: { top: 200, bottom: 240, left: 240, right: 240 },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" },
        left: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" },
        right: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" },
      },
      children: railNodes.length ? railNodes : [new Paragraph({ children: [] })],
    });

    const spacerCell = new TableCell({
      width: { size: gapW, type: WidthType.DXA },
      borders: NO_CELL_BORDERS,
      children: [new Paragraph({ children: [] })],
    });

    const mainCell = new TableCell({
      width: { size: mainW, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.TOP,
      margins: { top: 60, bottom: 240, left: 0, right: 0 },
      borders: NO_CELL_BORDERS,
      children: mainNodes.length ? mainNodes : [new Paragraph({ children: [] })],
    });

    const marginCell = () =>
      new TableCell({
        width: { size: 520, type: WidthType.DXA },
        borders: NO_CELL_BORDERS,
        children: [new Paragraph({ children: [] })],
      });

    children.push(
      new Paragraph({ spacing: { before: 0, after: 180 }, children: [] }),
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: isRtl
          ? [520, mainW, gapW, railW, 520]
          : [520, railW, gapW, mainW, 520],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            height: { value: 12600, rule: "atLeast" },
            children: isRtl
              ? [marginCell(), mainCell, spacerCell, railCell, marginCell()]
              : [marginCell(), railCell, spacerCell, mainCell, marginCell()],
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 5D. CRIMSON DARK — Charcoal Page + Crimson Ribbon Tabs & Framed Portrait
  // =========================================================================
  else if (template === "crimson-dark") {
    const crimson = isOriginal ? "991B1B" : paletteHex;
    const darkCanvas = "121318";
    pageBgHex = darkCanvas;
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "rect-white")
        : null;

    const photoW = 2400;
    const textW = A4_WIDTH_TWIPS - photoW;

    const headerTextParagraphs: Paragraph[] = [
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 30 },
        children: [
          makeRun((personal.fullName || "Your Full Name").toUpperCase(), {
            bold: true,
            size: 52,
            color: "FFFFFF",
            isRtl,
          }),
        ],
      }),
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        spacing: { before: 0, after: 0 },
        children: [
          makeRun((personal.jobTitle || "Your Designation").toUpperCase(), {
            bold: true,
            size: 20,
            color: "FECDD3",
            isRtl,
          }),
        ],
      }),
    ];

    const headerTextCell = new TableCell({
      width: { size: showPhoto ? textW : A4_WIDTH_TWIPS, type: WidthType.DXA },
      verticalAlign: VerticalAlignTable.BOTTOM,
      shading: { type: ShadingType.CLEAR, fill: darkCanvas, color: "auto" },
      margins: { top: 320, bottom: 180, left: 560, right: 200 },
      borders: NO_CELL_BORDERS,
      children: headerTextParagraphs,
    });

    const headerCells: TableCell[] = showPhoto
      ? (() => {
          const picCell = new TableCell({
            width: { size: photoW, type: WidthType.DXA },
            verticalAlign: VerticalAlignTable.CENTER,
            shading: {
              type: ShadingType.CLEAR,
              fill: darkCanvas,
              color: "auto",
            },
            margins: { top: 240, bottom: 120, left: 120, right: 480 },
            borders: NO_CELL_BORDERS,
            children: makePhotoOrAvatarBlock(wordImg, personal.fullName, {
              widthPx: 122,
              heightPx: 146,
              align: isRtl ? AlignmentType.LEFT : AlignmentType.RIGHT,
              badgeFillHex: crimson,
              badgeTextHex: "FFFFFF",
            }),
          });
          return isRtl
            ? [picCell, headerTextCell]
            : [headerTextCell, picCell];
        })()
      : [headerTextCell];

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: showPhoto
          ? isRtl
            ? [photoW, textW]
            : [textW, photoW]
          : [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [new TableRow({ cantSplit: true, children: headerCells })],
      })
    );

    const contactStr = [personal.phone, personal.email, personal.location]
      .filter(Boolean)
      .join("   ·   ");

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
                shading: {
                  type: ShadingType.CLEAR,
                  fill: crimson,
                  color: "auto",
                },
                margins: { top: 180, bottom: 180, left: 560, right: 560 },
                borders: NO_CELL_BORDERS,
                children: [
                  ...(summary.trim()
                    ? [
                        new Paragraph({
                          bidirectional: isRtl || undefined,
                          alignment: align,
                          spacing: { before: 0, after: 80, line: 256 },
                          children: [
                            makeRun(summary.trim(), {
                              size: 19,
                              color: "FFFFFF",
                              isRtl,
                            }),
                          ],
                        }),
                      ]
                    : []),
                  ...(contactStr
                    ? [
                        new Paragraph({
                          bidirectional: isRtl || undefined,
                          alignment: align,
                          spacing: { before: 0, after: 0 },
                          children: [
                            makeRun(contactStr, {
                              bold: true,
                              size: 18,
                              color: "FFFFFF",
                              isRtl,
                            }),
                          ],
                        }),
                      ]
                    : []),
                ],
              }),
            ],
          }),
        ],
      })
    );

    const bodyW = A4_WIDTH_TWIPS - 1120;
    const bodyNodes: Array<Paragraph | Table> = [];

    const addCrimsonHeader = (label: string) => {
      const tabCell = new TableCell({
        width: { size: 3400, type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: crimson, color: "auto" },
        margins: { top: 60, bottom: 60, left: 160, right: 160 },
        borders: {
          top: NO_BORDER,
          left: NO_BORDER,
          right: NO_BORDER,
          bottom: { style: BorderStyle.SINGLE, size: 12, color: crimson },
        },
        children: [
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            keepNext: true,
            spacing: { before: 0, after: 0 },
            children: [
              makeRun(label.toUpperCase(), {
                bold: true,
                size: 20,
                color: "FFFFFF",
                isRtl,
              }),
            ],
          }),
        ],
      });
      const lineCell = new TableCell({
        width: { size: bodyW - 3400, type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: darkCanvas, color: "auto" },
        borders: {
          top: NO_BORDER,
          left: NO_BORDER,
          right: NO_BORDER,
          bottom: { style: BorderStyle.SINGLE, size: 12, color: crimson },
        },
        children: [new Paragraph({ children: [] })],
      });
      bodyNodes.push(
        new Paragraph({ spacing: { before: 140, after: 0 }, children: [] }),
        new Table({
          width: { size: bodyW, type: WidthType.DXA },
          columnWidths: isRtl
            ? [bodyW - 3400, 3400]
            : [3400, bodyW - 3400],
          layout: TableLayoutType.FIXED,
          borders: NO_TABLE_BORDERS,
          rows: [
            new TableRow({
              cantSplit: true,
              children: isRtl ? [lineCell, tabCell] : [tabCell, lineCell],
            }),
          ],
        })
      );
    };

    if (validExp.length > 0) {
      addCrimsonHeader("Work Experience");
      for (const exp of validExp) {
        const range = [exp.startDate, exp.current ? "Present" : exp.endDate]
          .filter(Boolean)
          .join(" – ");
        bodyNodes.push(
          new Table({
            width: { size: bodyW, type: WidthType.DXA },
            columnWidths: [2600, bodyW - 2600],
            layout: TableLayoutType.FIXED,
            borders: NO_TABLE_BORDERS,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 2600, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: darkCanvas,
                      color: "auto",
                    },
                    margins: { top: 90, bottom: 40, left: 0, right: 120 },
                    borders: NO_CELL_BORDERS,
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 15 },
                        children: [
                          makeRun(exp.role.toUpperCase(), {
                            bold: true,
                            size: 18,
                            color: "FFFFFF",
                            isRtl,
                          }),
                        ],
                      }),
                      new Paragraph({
                        spacing: { before: 0, after: 0 },
                        children: [
                          makeRun(range, {
                            size: 17,
                            color: "CBD5E1",
                            isRtl,
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: bodyW - 2600, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: darkCanvas,
                      color: "auto",
                    },
                    margins: { top: 90, bottom: 40, left: 80, right: 0 },
                    borders: NO_CELL_BORDERS,
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 25 },
                        children: [
                          makeRun(
                            [exp.company, exp.location]
                              .filter(Boolean)
                              .join(" · ")
                              .toUpperCase(),
                            { bold: true, size: 19, color: "FFFFFF", isRtl }
                          ),
                        ],
                      }),
                      ...exp.bullets
                        .filter((b) => b.trim())
                        .map(
                          (b) =>
                            new Paragraph({
                              bullet: { level: 0 },
                              spacing: { before: 8, after: 20 },
                              children: [
                                makeRun(b.trim(), {
                                  size: 18,
                                  color: "E2E8F0",
                                  isRtl,
                                }),
                              ],
                            })
                        ),
                    ],
                  }),
                ],
              }),
            ],
          })
        );
      }
    }

    if (validEdu.length > 0) {
      addCrimsonHeader("Education");
      for (const edu of validEdu) {
        bodyNodes.push(
          new Table({
            width: { size: bodyW, type: WidthType.DXA },
            columnWidths: [2600, bodyW - 2600],
            layout: TableLayoutType.FIXED,
            borders: NO_TABLE_BORDERS,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 2600, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: darkCanvas,
                      color: "auto",
                    },
                    margins: { top: 80, bottom: 30, left: 0, right: 120 },
                    borders: NO_CELL_BORDERS,
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 10 },
                        children: [
                          makeRun(edu.institution.toUpperCase(), {
                            bold: true,
                            size: 18,
                            color: "FFFFFF",
                            isRtl,
                          }),
                        ],
                      }),
                      new Paragraph({
                        spacing: { before: 0, after: 0 },
                        children: [
                          makeRun(edu.year, {
                            size: 17,
                            color: "CBD5E1",
                            isRtl,
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: bodyW - 2600, type: WidthType.DXA },
                    shading: {
                      type: ShadingType.CLEAR,
                      fill: darkCanvas,
                      color: "auto",
                    },
                    margins: { top: 80, bottom: 30, left: 80, right: 0 },
                    borders: NO_CELL_BORDERS,
                    children: [
                      new Paragraph({
                        spacing: { before: 0, after: 15 },
                        children: [
                          makeRun(edu.degree.toUpperCase(), {
                            bold: true,
                            size: 19,
                            color: "FFFFFF",
                            isRtl,
                          }),
                        ],
                      }),
                      ...(edu.details
                        ? [
                            new Paragraph({
                              spacing: { before: 0, after: 0 },
                              children: [
                                makeRun(edu.details, {
                                  size: 18,
                                  color: "CBD5E1",
                                  isRtl,
                                }),
                              ],
                            }),
                          ]
                        : []),
                    ],
                  }),
                ],
              }),
            ],
          })
        );
      }
    }

    if (skills.length > 0) {
      addCrimsonHeader("Key Skills");
      bodyNodes.push(
        new Paragraph({
          spacing: { before: 70, after: 40 },
          children: [
            makeRun(skills.join("  ·  "), {
              size: 19,
              color: "F8FAFC",
              isRtl,
            }),
          ],
        })
      );
    }

    if (validRefs.length > 0) {
      addCrimsonHeader("Reference");
      for (const ref of validRefs) {
        bodyNodes.push(
          new Paragraph({
            spacing: { before: 70, after: 30 },
            children: [
              makeRun(
                `${ref.name.toUpperCase()}${ref.title ? `, ${ref.title}` : ""}${ref.contact ? ` · ${ref.contact}` : ""}`,
                { size: 18, color: "E2E8F0", isRtl }
              ),
            ],
          })
        );
      }
    }

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
                shading: {
                  type: ShadingType.CLEAR,
                  fill: darkCanvas,
                  color: "auto",
                },
                margins: { top: 120, bottom: 360, left: 560, right: 560 },
                borders: NO_CELL_BORDERS,
                children: bodyNodes,
              }),
            ],
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 5E. COBALT WAVE — White Canvas + Cobalt Corner Waves + Soft Blue Card & Pills
  // =========================================================================
  else if (template === "cobalt-wave") {
    const cobalt = isOriginal ? "1D4ED8" : paletteHex;
    const cardBg = isOriginal
      ? "DBEAFE"
      : stripHash(ACCENT_COLORS[options.accent].softBg);
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "circle-white", "FFFFFF")
        : null;

    const topWavePng = await drawCanvasBannerPng(900, 72, (ctx, w, h) => {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `#${cobalt}`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(310, 0);
      ctx.bezierCurveTo(260, 40, 180, 68, 0, h);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(w - 190, 0);
      ctx.bezierCurveTo(w - 140, 35, w - 70, 60, w, h);
      ctx.closePath();
      ctx.fill();
    });

    if (topWavePng) {
      children.push(
        new Paragraph({
          spacing: { before: 0, after: 40 },
          children: [
            new ImageRun({
              type: "png",
              data: topWavePng,
              transformation: { width: 794, height: 64 },
            }),
          ],
        })
      );
    }

    const headW = A4_WIDTH_TWIPS - 1120;
    const avatarW = showPhoto ? 2400 : 0;
    const cardW = headW - avatarW;
    const contactLines = [
      personal.phone ? `Phone: ${personal.phone}` : "",
      personal.email ? `Email: ${personal.email}` : "",
      personal.location ? `Address: ${personal.location}` : "",
    ].filter(Boolean);

    const headCells: TableCell[] = [];
    if (showPhoto) {
      headCells.push(
        new TableCell({
          width: { size: avatarW, type: WidthType.DXA },
          verticalAlign: VerticalAlignTable.CENTER,
          margins: { top: 40, bottom: 40, left: 0, right: 180 },
          borders: NO_CELL_BORDERS,
          children: makePhotoOrAvatarBlock(wordImg, personal.fullName, {
            widthPx: 126,
            heightPx: 126,
            align: AlignmentType.CENTER,
            badgeFillHex: cobalt,
            badgeTextHex: "FFFFFF",
          }),
        })
      );
    }
    headCells.push(
      new TableCell({
        width: { size: cardW, type: WidthType.DXA },
        verticalAlign: VerticalAlignTable.CENTER,
        shading: { type: ShadingType.CLEAR, fill: cardBg, color: "auto" },
        margins: { top: 200, bottom: 200, left: 260, right: 260 },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 6, color: cobalt },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: cobalt },
          left: { style: BorderStyle.SINGLE, size: 6, color: cobalt },
          right: { style: BorderStyle.SINGLE, size: 6, color: cobalt },
        },
        children: [
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 20 },
            children: [
              makeRun((personal.fullName || "Your Full Name").toUpperCase(), {
                bold: true,
                size: 42,
                color: cobalt,
                isRtl,
              }),
            ],
          }),
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            spacing: { before: 0, after: 80 },
            children: [
              makeRun(personal.jobTitle || "Target Professional Title", {
                bold: true,
                size: 21,
                color: "1E293B",
                isRtl,
              }),
            ],
          }),
          ...contactLines.map(
            (line) =>
              new Paragraph({
                bidirectional: isRtl || undefined,
                alignment: align,
                spacing: { before: 10, after: 20 },
                children: [
                  makeRun(line, { size: 18, color: "1E293B", isRtl }),
                ],
              })
          ),
        ],
      })
    );

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [560, ...(showPhoto ? [avatarW, cardW] : [cardW]), 560],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 560, type: WidthType.DXA },
                borders: NO_CELL_BORDERS,
                children: [new Paragraph({ children: [] })],
              }),
              ...headCells,
              new TableCell({
                width: { size: 560, type: WidthType.DXA },
                borders: NO_CELL_BORDERS,
                children: [new Paragraph({ children: [] })],
              }),
            ],
          }),
        ],
      })
    );

    const leftW = 3600;
    const rightW = headW - leftW;
    const leftNodes: Array<Paragraph | Table> = [];
    const rightNodes: Array<Paragraph | Table> = [];

    const addCobaltPill = (
      arr: Array<Paragraph | Table>,
      label: string,
      w: number
    ) => {
      arr.push(
        new Paragraph({ spacing: { before: 140, after: 0 }, children: [] }),
        makeRibbonBanner(label, w, cobalt, "FFFFFF", null, isRtl),
        new Paragraph({ spacing: { before: 0, after: 40 }, children: [] })
      );
    };

    if (skills.length > 0) {
      addCobaltPill(leftNodes, "Personal Skills", leftW - 180);
      for (const s of skills) {
        leftNodes.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { before: 10, after: 22 },
            children: [makeRun(s, { size: 18, color: "1E293B", isRtl })],
          })
        );
      }
    }
    if (validHobbies.length > 0) {
      addCobaltPill(leftNodes, "HOBBIES", leftW - 180);
      for (const h of validHobbies) {
        leftNodes.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { before: 10, after: 22 },
            children: [makeRun(h, { size: 18, color: "1E293B", isRtl })],
          })
        );
      }
    }
    if (languages.length > 0) {
      addCobaltPill(leftNodes, "Languages", leftW - 180);
      for (const l of languages) {
        leftNodes.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { before: 10, after: 22 },
            children: [makeRun(l, { size: 18, color: "1E293B", isRtl })],
          })
        );
      }
    }

    if (summary.trim()) {
      addCobaltPill(rightNodes, "Career Objective", rightW - 220);
      rightNodes.push(
        new Paragraph({
          spacing: { before: 20, after: 60, line: 256 },
          children: [
            makeRun(summary.trim(), { size: 19, color: "334155", isRtl }),
          ],
        })
      );
    }
    if (validEdu.length > 0) {
      addCobaltPill(rightNodes, "Education", rightW - 220);
      for (const edu of validEdu) {
        rightNodes.push(
          ...makeEduList(edu, rightW - 240, isRtl, {
            title: "0F172A",
            meta: "475569",
          })
        );
      }
    }
    if (validExp.length > 0) {
      addCobaltPill(rightNodes, "Experience", rightW - 220);
      for (const exp of validExp) {
        rightNodes.push(
          ...makeExpList(exp, rightW - 240, isRtl, {
            title: "0F172A",
            meta: "475569",
            body: "334155",
          })
        );
      }
    }

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [560, leftW, rightW, 560],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 560, type: WidthType.DXA },
                borders: NO_CELL_BORDERS,
                children: [new Paragraph({ children: [] })],
              }),
              new TableCell({
                width: { size: leftW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                margins: { top: 60, bottom: 200, left: 0, right: 180 },
                borders: NO_CELL_BORDERS,
                children: leftNodes.length
                  ? leftNodes
                  : [new Paragraph({ children: [] })],
              }),
              new TableCell({
                width: { size: rightW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                margins: { top: 60, bottom: 200, left: 220, right: 0 },
                borders: NO_CELL_BORDERS,
                children: rightNodes.length
                  ? rightNodes
                  : [new Paragraph({ children: [] })],
              }),
              new TableCell({
                width: { size: 560, type: WidthType.DXA },
                borders: NO_CELL_BORDERS,
                children: [new Paragraph({ children: [] })],
              }),
            ],
          }),
        ],
      })
    );
  }

  // =========================================================================
  // 6. ROYAL BIODATA (Screenshot 60)
  // =========================================================================
  else if (template === "royal-biodata") {
    const maroon = isOriginal
      ? "5B0B13"
      : options.accent === "gold"
        ? "453211"
        : paletteHex;
    const gold = "E8C37A";
    pageBgHex = maroon;

    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "rounded-gold", gold)
        : null;

    const ornamentHeaderPng = await drawCanvasBannerPng(900, 74, (ctx, w, h) => {
      ctx.fillStyle = `#${maroon}`;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = `#${gold}`;
      ctx.lineWidth = 2.5;
      // Left corner flourish
      ctx.beginPath();
      ctx.moveTo(26, 62);
      ctx.quadraticCurveTo(30, 20, 96, 18);
      ctx.stroke();
      // Right corner flourish
      ctx.beginPath();
      ctx.moveTo(w - 26, 62);
      ctx.quadraticCurveTo(w - 30, 20, w - 96, 18);
      ctx.stroke();
      // Center crest
      ctx.fillStyle = `#${gold}`;
      ctx.beginPath();
      ctx.arc(w / 2, 26, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w / 2 - 48, 26);
      ctx.quadraticCurveTo(w / 2 - 22, 12, w / 2 - 8, 26);
      ctx.moveTo(w / 2 + 48, 26);
      ctx.quadraticCurveTo(w / 2 + 22, 12, w / 2 + 8, 26);
      ctx.stroke();
    });

    if (ornamentHeaderPng) {
      children.push(
        new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [
            new ImageRun({
              type: "png",
              data: ornamentHeaderPng,
              transformation: { width: 794, height: 65 },
            }),
          ],
        })
      );
    }

    const innerW = A4_WIDTH_TWIPS - 1400;
    const photoW = showPhoto ? 2800 : 0;
    const infoW = innerW - photoW;

    const highestDegree =
      validEdu.length > 0
        ? [validEdu[0].degree, validEdu[0].institution]
            .filter(Boolean)
            .join(", ")
        : "";

    const personalRows = [
      makeColonPairParagraph("Name", personal.fullName, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Date of Birth", biodata?.dob, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Gender", biodata?.gender, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Marital Status", biodata?.maritalStatus, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Religion", biodata?.religion, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Community", biodata?.caste, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Height", biodata?.height, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Complexion", biodata?.complexion, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Blood Group", biodata?.bloodGroup, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Job / Role", personal.jobTitle, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Highest Degree", highestDegree, gold, "FFFFFF", 2000, isRtl),
      makeColonPairParagraph("Annual Income", biodata?.annualIncome, gold, "FFFFFF", 2000, isRtl),
    ].filter((p): p is Paragraph => Boolean(p));

    const bodyNodes: Array<Paragraph | Table> = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 220 },
        children: [
          makeRun(personal.fullName || "Your Full Name", {
            bold: true,
            size: 52,
            color: gold,
            font: "Georgia",
            isRtl,
          }),
        ],
      }),
      new Table({
        width: { size: innerW, type: WidthType.DXA },
        columnWidths: showPhoto ? [photoW, infoW] : [innerW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              ...(showPhoto
                ? [
                    new TableCell({
                      width: { size: photoW, type: WidthType.DXA },
                      verticalAlign: VerticalAlignTable.TOP,
                      shading: {
                        type: ShadingType.CLEAR,
                        fill: maroon,
                        color: "auto",
                      },
                      margins: { top: 40, bottom: 40, left: 0, right: 240 },
                      borders: NO_CELL_BORDERS,
                      children: makePhotoOrAvatarBlock(
                        wordImg,
                        personal.fullName,
                        {
                          widthPx: 146,
                          heightPx: 178,
                          align: AlignmentType.CENTER,
                          badgeFillHex: maroon,
                          badgeTextHex: gold,
                          badgeBorderHex: gold,
                        }
                      ),
                    }),
                  ]
                : []),
              new TableCell({
                width: { size: infoW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                shading: {
                  type: ShadingType.CLEAR,
                  fill: maroon,
                  color: "auto",
                },
                margins: { top: 0, bottom: 80, left: 80, right: 0 },
                borders: NO_CELL_BORDERS,
                children: [
                  new Paragraph({
                    keepNext: true,
                    spacing: { before: 0, after: 70 },
                    children: [
                      makeRun("PERSONAL INFO", {
                        bold: true,
                        size: 23,
                        color: gold,
                        isRtl,
                      }),
                    ],
                  }),
                  ...personalRows,
                ],
              }),
            ],
          }),
        ],
      }),
    ];

    const addBiodataPairs = (
      heading: string,
      pairs: Array<[string, string | undefined]>
    ) => {
      const valid = pairs.filter(([, v]) => Boolean(v && v.trim()));
      if (valid.length === 0) return;
      bodyNodes.push(
        new Paragraph({
          keepNext: true,
          indent: { left: 2600 },
          spacing: { before: 190, after: 60 },
          children: [
            makeRun(heading, { bold: true, size: 23, color: gold, isRtl }),
          ],
        })
      );
      for (const [k, v] of valid) {
        bodyNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            indent: { left: 2600 },
            spacing: { before: 20, after: 28 },
            tabStops: [{ type: TabStopType.LEFT, position: 4700 }],
            children: [
              makeRun(k, { bold: true, size: 19, color: gold, isRtl }),
              makeRun(`\t:   ${v!.trim()}`, {
                size: 19,
                color: "FFFFFF",
                isRtl,
              }),
            ],
          })
        );
      }
    };

    addBiodataPairs("Family Details", [
      ["Father's Name", biodata?.fatherName],
      ["Father's Job", biodata?.fatherJob],
      ["Mother's Name", biodata?.motherName],
      ["Mother's Job", biodata?.motherJob],
      ["Siblings", biodata?.siblings],
    ]);

    if (validEdu.length > 0 || validExp.length > 0) {
      bodyNodes.push(
        new Paragraph({
          keepNext: true,
          indent: { left: 2600 },
          spacing: { before: 190, after: 60 },
          children: [
            makeRun("Education & Career", {
              bold: true,
              size: 23,
              color: gold,
              isRtl,
            }),
          ],
        })
      );
      for (const edu of validEdu) {
        bodyNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            indent: { left: 2600 },
            spacing: { before: 15, after: 25 },
            children: [
              makeRun(edu.degree, { bold: true, size: 19, color: gold, isRtl }),
              makeRun(
                `${edu.institution ? ` — ${edu.institution}` : ""}${
                  edu.year ? ` (${edu.year})` : ""
                }`,
                { size: 19, color: "FFFFFF", isRtl }
              ),
            ],
          })
        );
      }
      for (const exp of validExp.slice(0, 2)) {
        bodyNodes.push(
          new Paragraph({
            bidirectional: isRtl || undefined,
            alignment: align,
            indent: { left: 2600 },
            spacing: { before: 15, after: 25 },
            children: [
              makeRun(exp.role, { bold: true, size: 19, color: gold, isRtl }),
              makeRun(exp.company ? ` at ${exp.company}` : "", {
                size: 19,
                color: "FFFFFF",
                isRtl,
              }),
            ],
          })
        );
      }
    }

    addBiodataPairs("Hobbies and Interests", [
      ["Hobbies", validHobbies.join(", ")],
      ["Languages", languages.join(", ")],
      ["Skills", skills.slice(0, 5).join(", ")],
    ]);

    addBiodataPairs("CONTACT DETAILS", [
      ["Phone", personal.phone],
      ["Email", personal.email],
      ["Address", personal.location],
    ]);

    const ornamentFooterPng = await drawCanvasBannerPng(900, 62, (ctx, w, h) => {
      ctx.fillStyle = `#${maroon}`;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = `#${gold}`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(26, 8);
      ctx.quadraticCurveTo(30, h - 18, 96, h - 16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w - 26, 8);
      ctx.quadraticCurveTo(w - 30, h - 18, w - 96, h - 16);
      ctx.stroke();
    });

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
                shading: {
                  type: ShadingType.CLEAR,
                  fill: maroon,
                  color: "auto",
                },
                margins: { top: 80, bottom: 180, left: 700, right: 700 },
                borders: NO_CELL_BORDERS,
                children: bodyNodes,
              }),
            ],
          }),
        ],
      })
    );

    if (ornamentFooterPng) {
      children.push(
        new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [
            new ImageRun({
              type: "png",
              data: ornamentFooterPng,
              transformation: { width: 794, height: 54 },
            }),
          ],
        })
      );
    }
  }

  // =========================================================================
  // 7. GOLD & SLATE BIODATA (Screenshot 62)
  // =========================================================================
  else {
    const ochre = isOriginal ? "B48936" : paletteHex;
    const charcoal = "222222";
    const wordImg =
      showPhoto && personal.photoUrl
        ? await loadImageForWord(personal.photoUrl, "circle-gold", ochre)
        : null;

    const waveBgPng = await drawCanvasBannerPng(900, 62, (ctx, w, h) => {
      ctx.fillStyle = "#4F473E";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#FAF3EB";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.55);
      ctx.quadraticCurveTo(w * 0.35, h * 0.95, w * 0.65, h * 0.3);
      ctx.quadraticCurveTo(w * 0.85, 0, w, h * 0.15);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    });

    const halfW = Math.floor(A4_WIDTH_TWIPS / 2);
    const otherHalfW = A4_WIDTH_TWIPS - halfW;

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: showPhoto ? [7800, A4_WIDTH_TWIPS - 7800] : [A4_WIDTH_TWIPS],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: {
                  size: showPhoto ? 7800 : A4_WIDTH_TWIPS,
                  type: WidthType.DXA,
                },
                verticalAlign: VerticalAlignTable.CENTER,
                shading: {
                  type: ShadingType.CLEAR,
                  fill: "4F473E",
                  color: "auto",
                },
                margins: { top: 320, bottom: 180, left: 600, right: 200 },
                borders: NO_CELL_BORDERS,
                children: [
                  new Paragraph({
                    bidirectional: isRtl || undefined,
                    alignment: align,
                    spacing: { before: 0, after: 20 },
                    children: [
                      makeRun(personal.fullName || "Your Full Name", {
                        bold: true,
                        size: 52,
                        color: "FFFFFF",
                        isRtl,
                      }),
                    ],
                  }),
                  ...(personal.jobTitle
                    ? [
                        new Paragraph({
                          bidirectional: isRtl || undefined,
                          alignment: align,
                          spacing: { before: 0, after: 0 },
                          children: [
                            makeRun(personal.jobTitle, {
                              bold: true,
                              size: 21,
                              color: "FDE68A",
                              isRtl,
                            }),
                          ],
                        }),
                      ]
                    : []),
                ],
              }),
              ...(showPhoto
                ? [
                    new TableCell({
                      width: {
                        size: A4_WIDTH_TWIPS - 7800,
                        type: WidthType.DXA,
                      },
                      verticalAlign: VerticalAlignTable.CENTER,
                      shading: {
                        type: ShadingType.CLEAR,
                        fill: "4F473E",
                        color: "auto",
                      },
                      margins: { top: 180, bottom: 140, left: 100, right: 480 },
                      borders: NO_CELL_BORDERS,
                      children: makePhotoOrAvatarBlock(
                        wordImg,
                        personal.fullName,
                        {
                          widthPx: 132,
                          heightPx: 132,
                          align: AlignmentType.RIGHT,
                          badgeFillHex: ochre,
                          badgeTextHex: "FFFFFF",
                          badgeBorderHex: ochre,
                        }
                      ),
                    }),
                  ]
                : []),
            ],
          }),
        ],
      })
    );

    if (waveBgPng) {
      children.push(
        new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [
            new ImageRun({
              type: "png",
              data: waveBgPng,
              transformation: { width: 794, height: 54 },
            }),
          ],
        })
      );
    }

    const leftNodes: Paragraph[] = [];
    const rightNodes: Paragraph[] = [];

    const addToneHeading = (arr: Paragraph[], title: string) => {
      arr.push(
        new Paragraph({
          bidirectional: isRtl || undefined,
          alignment: align,
          keepNext: true,
          spacing: { before: 160, after: 70 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 6, color: "FFFFFF" },
          },
          children: [
            makeRun(title.toUpperCase(), {
              bold: true,
              size: 20,
              color: "FFFFFF",
              isRtl,
            }),
          ],
        })
      );
    };

    const pushPairs = (
      arr: Paragraph[],
      pairs: Array<[string, string | undefined]>
    ) => {
      for (const [k, v] of pairs) {
        const p = makeColonPairParagraph(k, v, "FFFFFF", "FFFFFF", 2000, isRtl);
        if (p) arr.push(p);
      }
    };

    addToneHeading(leftNodes, "Family Details");
    pushPairs(leftNodes, [
      ["Father's Name", biodata?.fatherName],
      ["Father's Job", biodata?.fatherJob],
      ["Mother's Name", biodata?.motherName],
      ["Mother's Job", biodata?.motherJob],
      ["Siblings", biodata?.siblings],
    ]);

    if (validEdu.length > 0) {
      addToneHeading(leftNodes, "Education");
      for (const edu of validEdu) {
        leftNodes.push(
          new Paragraph({
            spacing: { before: 40, after: 10 },
            children: [
              makeRun(edu.degree, {
                bold: true,
                size: 19,
                color: "FFFFFF",
                isRtl,
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 0, after: 35 },
            children: [
              makeRun(
                [edu.institution, edu.year].filter(Boolean).join(" · "),
                { size: 18, color: "FEF3C7", isRtl }
              ),
            ],
          })
        );
      }
    }

    if (skills.length > 0) {
      addToneHeading(leftNodes, "Skills & Qualifications");
      leftNodes.push(
        new Paragraph({
          spacing: { before: 20, after: 50, line: 256 },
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

    if (validHobbies.length > 0 || languages.length > 0) {
      addToneHeading(leftNodes, "Hobbies & Interests");
      pushPairs(leftNodes, [
        ["Hobbies", validHobbies.join(", ")],
        ["Languages", languages.join(", ")],
      ]);
    }

    addToneHeading(rightNodes, "Personal Info");
    pushPairs(rightNodes, [
      ["Name", personal.fullName],
      ["Date of Birth", biodata?.dob],
      ["Gender", biodata?.gender],
      ["Marital Status", biodata?.maritalStatus],
      ["Religion", biodata?.religion],
      ["Community", biodata?.caste],
      ["Height", biodata?.height],
      ["Complexion", biodata?.complexion],
      ["Blood Group", biodata?.bloodGroup],
    ]);

    addToneHeading(rightNodes, "Contact Details");
    pushPairs(rightNodes, [
      ["Phone", personal.phone],
      ["Email", personal.email],
      ["Address", personal.location],
      ["Website", personal.website],
    ]);

    addToneHeading(rightNodes, "Career");
    pushPairs(rightNodes, [
      ["Job Title", personal.jobTitle],
      ["Company", validExp[0]?.company],
      ["Annual Income", biodata?.annualIncome],
    ]);

    children.push(
      new Table({
        width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
        columnWidths: isRtl ? [otherHalfW, halfW] : [halfW, otherHalfW],
        layout: TableLayoutType.FIXED,
        borders: NO_TABLE_BORDERS,
        rows: [
          new TableRow({
            height: { value: 13200, rule: "atLeast" },
            children: [
              new TableCell({
                width: { size: halfW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                shading: {
                  type: ShadingType.CLEAR,
                  fill: ochre,
                  color: "auto",
                },
                margins: { top: 240, bottom: 320, left: 480, right: 340 },
                borders: NO_CELL_BORDERS,
                children: leftNodes,
              }),
              new TableCell({
                width: { size: otherHalfW, type: WidthType.DXA },
                verticalAlign: VerticalAlignTable.TOP,
                shading: {
                  type: ShadingType.CLEAR,
                  fill: charcoal,
                  color: "auto",
                },
                margins: { top: 240, bottom: 320, left: 360, right: 480 },
                borders: NO_CELL_BORDERS,
                children: rightNodes,
              }),
            ],
          }),
        ],
      })
    );
  }

  return new Document({
    creator: personal.fullName || "FolioCV",
    title: `${personal.fullName || "Resume"} — CV`,
    ...(pageBgHex ? { background: { color: pageBgHex } } : {}),
    sections: [
      {
        properties: {
          page: {
            size: {
              width: A4_WIDTH_TWIPS,
              height: A4_HEIGHT_TWIPS,
            },
            margin: {
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
            },
          },
        },
        children,
      },
    ],
  });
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

export async function buildCoverLetterWordDocument(
  cv: CVData,
  letter: string,
  options: {
    accent: AccentColorId;
    direction?: TextDirection;
  }
): Promise<Document> {
  const isRtl = options.direction === "rtl";
  const navyHex =
    options.accent === "original"
      ? "0B2256"
      : stripHash(ACCENT_COLORS[options.accent].hex);
  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

  const wordImg =
    cv.personal.showPhoto && cv.personal.photoUrl
      ? await loadImageForWord(cv.personal.photoUrl, "rect-white")
      : null;

  const topDiagonalPng = await drawCanvasBannerPng(900, 72, (ctx, w, h) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = `#${navyHex}`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(310, 0);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  });

  const bottomDiagonalPng = await drawCanvasBannerPng(900, 72, (ctx, w, h) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = `#${navyHex}`;
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(w - 310, h);
    ctx.closePath();
    ctx.fill();
  });

  const docChildren: Array<Paragraph | Table> = [];
  if (topDiagonalPng) {
    docChildren.push(
      new Paragraph({
        spacing: { before: 0, after: 100 },
        children: [
          new ImageRun({
            type: "png",
            data: topDiagonalPng,
            transformation: { width: 794, height: 64 },
          }),
        ],
      })
    );
  }

  const headContentW = A4_WIDTH_TWIPS - 1400;
  const photoW = cv.personal.showPhoto ? 2400 : 0;
  const nameW = headContentW - photoW;

  docChildren.push(
    new Table({
      width: { size: A4_WIDTH_TWIPS, type: WidthType.DXA },
      columnWidths: cv.personal.showPhoto
        ? [700, photoW, nameW, 700]
        : [700, headContentW, 700],
      layout: TableLayoutType.FIXED,
      borders: NO_TABLE_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 700, type: WidthType.DXA },
              borders: NO_CELL_BORDERS,
              children: [new Paragraph({ children: [] })],
            }),
            ...(cv.personal.showPhoto
              ? [
                  new TableCell({
                    width: { size: photoW, type: WidthType.DXA },
                    verticalAlign: VerticalAlignTable.CENTER,
                    margins: { top: 40, bottom: 40, left: 0, right: 200 },
                    borders: NO_CELL_BORDERS,
                    children: makePhotoOrAvatarBlock(
                      wordImg,
                      cv.personal.fullName,
                      {
                        widthPx: 118,
                        heightPx: 142,
                        align: AlignmentType.LEFT,
                        badgeFillHex: navyHex,
                        badgeTextHex: "FFFFFF",
                      }
                    ),
                  }),
                ]
              : []),
            new TableCell({
              width: { size: nameW, type: WidthType.DXA },
              verticalAlign: VerticalAlignTable.CENTER,
              margins: { top: 60, bottom: 60, left: 100, right: 0 },
              borders: NO_CELL_BORDERS,
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 40 },
                  border: {
                    bottom: {
                      style: BorderStyle.SINGLE,
                      size: 10,
                      color: navyHex,
                    },
                  },
                  children: [
                    makeRun(
                      (cv.personal.fullName || "Your Full Name").toUpperCase(),
                      {
                        bold: true,
                        size: 46,
                        color: navyHex,
                        font: "Georgia",
                        isRtl,
                      }
                    ),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 50, after: 0 },
                  children: [
                    makeRun(cv.personal.jobTitle || "Candidate", {
                      bold: true,
                      size: 20,
                      color: navyHex,
                      isRtl,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 700, type: WidthType.DXA },
              borders: NO_CELL_BORDERS,
              children: [new Paragraph({ children: [] })],
            }),
          ],
        }),
      ],
    })
  );

  for (const block of letter.split(/\n{2,}/)) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    docChildren.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        indent: { left: 900, right: 900 },
        spacing: { before: 110, after: 110, line: 288 },
        children: [
          makeRun(trimmed, { size: 21, color: "1E293B", isRtl }),
        ],
      })
    );
  }

  const footerItems = [
    cv.personal.phone ? `Phone: ${cv.personal.phone}` : "",
    cv.personal.email ? `Email: ${cv.personal.email}` : "",
    cv.personal.location ? `Address: ${cv.personal.location}` : "",
  ].filter(Boolean);

  for (const f of footerItems) {
    docChildren.push(
      new Paragraph({
        bidirectional: isRtl || undefined,
        alignment: align,
        indent: { left: 900, right: 900 },
        spacing: { before: 30, after: 20 },
        children: [makeRun(f, { size: 18, color: navyHex, isRtl })],
      })
    );
  }

  if (bottomDiagonalPng) {
    docChildren.push(
      new Paragraph({
        spacing: { before: 140, after: 0 },
        children: [
          new ImageRun({
            type: "png",
            data: bottomDiagonalPng,
            transformation: { width: 794, height: 64 },
          }),
        ],
      })
    );
  }

  return new Document({
    creator: cv.personal.fullName || "FolioCV",
    title: `${cv.personal.fullName || "Candidate"} — Cover Letter`,
    sections: [
      {
        properties: {
          page: {
            size: { width: A4_WIDTH_TWIPS, height: A4_HEIGHT_TWIPS },
            margin: { top: 0, bottom: 0, left: 0, right: 0 },
          },
        },
        children: docChildren,
      },
    ],
  });
}

export async function downloadCoverLetterAsWord(
  cv: CVData,
  letter: string,
  options: {
    accent: AccentColorId;
    direction?: TextDirection;
  }
): Promise<string> {
  const doc = await buildCoverLetterWordDocument(cv, letter, options);
  const blob = await Packer.toBlob(doc);
  const baseName = buildSafeFilename(cv.personal.fullName, "docx").replace(
    /\.docx$/i,
    ""
  );
  const filename = `${baseName}-cover-letter.docx`;
  triggerBlobDownload(blob, filename);
  return filename;
}
