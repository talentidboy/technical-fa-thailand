import { PDFDocument, PDFName, PDFRawStream, rgb, setCharacterSpacing, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { signerPicker, type Signer } from "@/lib/license/signatures";
import { bangkokDay, type AcademyLevel } from "./";

// ใบประกาศ Academy Licensing (Gold / Silver / Bronze) ตามแบบของสมาคม (Academy Certificate.pdf) — A4 แนวนอน 1 หน้า
// พื้นหลัง (โลโก้ + หัวใบ + สนาม) เป็นภาพจากไฟล์ต้นแบบที่ลบข้อความเดิมออกแล้ว · ชื่อ ฤดูกาล วันที่ และผู้ลงนาม พิมพ์จากข้อมูลจริง
// ตำแหน่งทั้งหมดเป็นพิกเซลบนภาพพื้นหลัง 3200 × 2263 (จุดกำเนิดมุมซ้ายบน)

const IMG = { w: 3200, h: 2263 };
const PAGE = { w: 841.89, h: (841.89 * IMG.h) / IMG.w };
const K = PAGE.w / IMG.w;
const WHITE = rgb(1, 1, 1);

const ASSET_DIR = path.join(process.cwd(), "src", "assets", "certificates");
const THAI_FONT = path.join(process.cwd(), "node_modules", "@fontsource", "noto-sans-thai", "files", "noto-sans-thai-thai-700-normal.woff");
const asset = (...p: string[]) => readFile(path.join(ASSET_DIR, ...p));

// เส้นลายเซ็นซ้าย/ขวา: ประธาน (ช่อง 1) และเลขาธิการ (ช่อง 2) ของหน้าจัดการลายเซ็น
const SIGN_LINES = [
  { slot: 1, x1: 646, x2: 1358, file: "academy-sig-president.png" },
  { slot: 2, x1: 1842, x2: 2554, file: "academy-sig-general-secretary.png" },
];

export type AcademyCertificate = { name: string; level: AcademyLevel; licenceNo: string | null; approvedAt: Date | null; expiresAt: Date };


const ddmmyyyy = (d: Date) => bangkokDay(d).split("-").reverse().join("/");

// ฤดูกาล = ปีที่อนุมัติ - ปีที่หมดอายุ (หมดอายุในปีเดียวกัน = นับถึงปีถัดไป ตามใบต้นแบบ 22/01/2025–31/12/2025 → 2025 - 2026)
// ไม่มีวันที่อนุมัติ = ฤดูกาลสุดท้ายก่อนหมดอายุ
export function seasonOf(approvedAt: Date | null, expiresAt: Date) {
  if (!approvedAt) {
    const to = Number(bangkokDay(expiresAt).slice(0, 4));
    return `${to - 1} - ${to}`;
  }
  const from = Number(bangkokDay(approvedAt).slice(0, 4));
  return `${from} - ${Math.max(from + 1, Number(bangkokDay(expiresAt).slice(0, 4)))}`;
}

type Run = { text: string; font: PDFFont; size: number; tracking?: number };
const runWidth = (r: Run) => r.font.widthOfTextAtSize(r.text, r.size) + (r.tracking ?? 0) * r.text.length;
const width = (runs: Run[]) => runs.reduce((n, r) => n + runWidth(r), 0);

function draw(page: PDFPage, runs: Run[], left: number, baseline: number) {
  let x = left;
  for (const r of runs) {
    page.pushOperators(setCharacterSpacing((r.tracking ?? 0) * K));
    page.drawText(r.text, { x: x * K, y: PAGE.h - baseline * K, size: r.size * K, font: r.font, color: WHITE });
    x += runWidth(r);
  }
  page.pushOperators(setCharacterSpacing(0));
}
const center = (page: PDFPage, runs: Run[], cx: number, baseline: number) => draw(page, runs, cx - width(runs) / 2, baseline);

// ตัวอักษรไทยในชื่อใช้ฟอนต์ไทย ส่วนที่เหลือใช้ Open Sans
const mixed = (text: string, latin: PDFFont, thai: PDFFont, size: number): Run[] =>
  (text.match(/[\u0E00-\u0E7F]+|[^\u0E00-\u0E7F]+/g) ?? []).map((t) => ({ text: t, font: /[\u0E00-\u0E7F]/.test(t) ? thai : latin, size }));

// ชื่ออคาเดมี: บรรทัดเดียวถ้าย่อไม่มาก · ยาวกว่านั้นแบ่ง 2 บรรทัดที่สมดุลที่สุด
function nameLines(name: string, latin: PDFFont, thai: PDFFont): { lines: Run[][]; size: number } {
  const MAX = 2480;
  const fit = (parts: string[], top: number) => Math.min(top, ...parts.map((p) => (MAX / width(mixed(p, latin, thai, 100))) * 100));
  const one = fit([name], 166);
  const words = name.split(" ");
  if (one >= 118 || words.length < 2) return { lines: [mixed(name, latin, thai, one)], size: one };
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const best = splits.map((parts) => ({ parts, size: fit(parts, 130) })).sort((a, b) => b.size - a.size)[0];
  return { lines: best.parts.map((p) => mixed(p, latin, thai, best.size)), size: best.size };
}

// ลายเซ็นที่แอดมินเพิ่มเองเป็นหมึกเข้มพื้นใส — ให้ PDF แสดงทุกพิกเซลเป็นสีขาว (Decode 1..1) ความโปร่งใสเดิมยังเป็นรูปลายเซ็น
async function embedWhiteInk(doc: PDFDocument, png: Uint8Array) {
  const img = await doc.embedPng(png);
  await img.embed();
  const x = doc.context.lookup(img.ref);
  if (x instanceof PDFRawStream && x.dict.has(PDFName.of("SMask"))) x.dict.set(PDFName.of("Decode"), doc.context.obj([1, 1, 1, 1, 1, 1]));
  return img;
}

// "Mrs. Nualphan Lamsam" → ["NUALPHAN", "LAMSAM"] (ตามต้นแบบ: ไม่มีคำนำหน้า Mr./Mrs. แต่คงฐานันดร เช่น M.L.)
function signerName(name: string) {
  const words = name.replace(/^(mr|mrs|ms|miss|dr)\.?\s+/i, "").trim().toUpperCase().split(/\s+/);
  return words.length < 2 ? words : [words.slice(0, -1).join(" "), words[words.length - 1]];
}

export async function academyCertificatePdf(c: AcademyCertificate) {
  const [pick, background, medium, regular, bold, thaiFont] = await Promise.all([
    signerPicker(),
    asset(`academy-${c.level.toLowerCase()}.jpg`),
    asset("fonts", "montserrat-latin-500-normal.woff"),
    asset("fonts", "open-sans-latin-400-normal.woff"),
    asset("fonts", "open-sans-latin-700-normal.woff"),
    readFile(THAI_FONT),
  ]);

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(`Academy Licensing ${c.level} Certificate - ${c.name}`);
  doc.setAuthor("Football Association of Thailand");
  const [mont, sans, sansBold, thai, bg] = await Promise.all([
    doc.embedFont(medium, { subset: true }),
    doc.embedFont(regular, { subset: true }),
    doc.embedFont(bold, { subset: true }),
    doc.embedFont(thaiFont, { subset: true }),
    doc.embedJpg(background),
  ]);

  const page = doc.addPage([PAGE.w, PAGE.h]);
  page.drawImage(bg, { x: 0, y: 0, width: PAGE.w, height: PAGE.h });

  const { lines, size } = nameLines(c.name.trim().replace(/\s+/g, " "), sansBold, thai);
  if (lines.length === 1) center(page, lines[0], 1600, 1170 + size * 0.36);
  else lines.forEach((l, i) => center(page, l, 1600, 1170 + size * 0.36 + (i - 0.5) * size * 1.2));

  const body = (text: string): Run => ({ text, font: mont, size: 55, tracking: 0.9 });
  center(page, [body("has satisfied the requirements of The Football Association of")], 1600, 1409);
  center(page, [body("Thailand’s Club and Academy Licensing Regulations and therefore")], 1600, 1474);
  center(page, [body("has been granted the licence for the "), { text: seasonOf(c.approvedAt, c.expiresAt), font: sans, size: 53 }, body(" season")], 1600, 1539);

  const signers = pick(c.approvedAt ?? new Date());
  for (const line of SIGN_LINES) {
    const s = signers.find((x) => x.slot === line.slot) as Signer;
    const cx = (line.x1 + line.x2) / 2;
    const img = s.tuned ? await doc.embedPng(await asset(line.file)) : await embedWhiteInk(doc, s.png);
    const k = Math.min(400 / img.width, 158 / img.height);
    page.drawImage(img, { x: (cx - (img.width * k) / 2) * K, y: PAGE.h - 1764 * K, width: img.width * k * K, height: img.height * k * K });
    page.drawLine({ start: { x: line.x1 * K, y: PAGE.h - 1777 * K }, end: { x: line.x2 * K, y: PAGE.h - 1777 * K }, thickness: 6 * K, color: WHITE });
    signerName(s.name).forEach((part, i) => {
      const runs = mixed(part, sansBold, thai, 56);
      const shrink = Math.min(1, 700 / width(runs));
      center(page, runs.map((r) => ({ ...r, size: r.size * shrink })), cx, 1915 + i * 78);
    });
    center(page, [{ text: s.title, font: mont, size: 48, tracking: 2 }], cx, 2105);
  }

  // มุมขวาล่าง: เลขที่ใบอนุญาต (ใบเดิมในทะเบียนที่ยังไม่มีเลข ไม่พิมพ์บรรทัดนี้) · วันที่อนุมัติ · วันหมดอายุ
  const corner = (text: string, baseline: number) => {
    const runs = mixed(text, sans, thai, 41.6);
    const k = Math.min(1, 560 / width(runs));
    draw(page, runs.map((r) => ({ ...r, size: r.size * k })), 2547, baseline);
  };
  if (c.licenceNo) corner(`License No. : ${c.licenceNo}`, c.approvedAt ? 2056 : 2114);
  if (c.approvedAt) corner(`License on : ${ddmmyyyy(c.approvedAt)}`, 2114);
  corner(`Expiration Date : ${ddmmyyyy(c.expiresAt)}`, 2172);
  return doc.save();
}
