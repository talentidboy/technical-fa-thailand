import {
  PDFDocument,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  type RGB,
  pushGraphicsState,
  popGraphicsState,
  rectangle,
  clip,
  endPath,
} from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { SIG_BOX, signerPicker, type Signer, type SignerChoice } from "./signatures";

// ใบประกาศผู้ฝึกสอนระดับ C / B / A / PRO ตามแบบของสมาคม (Main Cer Diploma / Main Cer Licence)
//   - Diploma = A4 แนวตั้ง 1 หน้า
//   - Licence = A4 แนวนอน 2 หน้า (หน้า: รูป + ข้อมูลใบอนุญาต, หลัง: ข้อความรับรอง AFC + ลายเซ็น)
// พื้นหลังเส้นโค้งกรมท่า-ทองเป็นเวกเตอร์จากไฟล์ต้นฉบับ AFC Coaching Convention (fat-backgrounds.pdf)
// ตำแหน่ง/ขนาดตัวอักษรอ้างอิงจากไฟล์ Word ต้นแบบ (หน่วย pt, จุดกำเนิดมุมซ้ายล่าง)

export const AFC_LEVELS: Record<string, string> = { PRO: "PRO", A: "A", B: "B", C: "C" };

// ลายเซ็น 3 ตำแหน่งมาจาก lib/license/signatures.ts — เลือกตามวันที่ออกใบ (แอดมินเปลี่ยนลายเซ็นได้ที่ /signatures)
const ASSOCIATION = "Football Association of Thailand";
const PLACE = "Bangkok";

const A4 = { w: 595.32, h: 841.92 };
const ASSET_DIR = path.join(process.cwd(), "src", "assets", "certificates");
const THAI_FONT_DIR = path.join(process.cwd(), "node_modules", "@fontsource", "noto-sans-thai", "files");

const NAVY = rgb(0.122, 0.165, 0.357);
const INK = rgb(0.2, 0.22, 0.27);
const LINE = rgb(0.11, 0.13, 0.27);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const bkk = (d: Date) => new Date(d.toLocaleString("en-US", { timeZone: "Asia/Bangkok" }));
const pad = (n: number) => String(n).padStart(2, "0");
const dotDate = (d: Date) => {
  const x = bkk(d);
  return `${pad(x.getDate())}.${pad(x.getMonth() + 1)}.${x.getFullYear()}`;
};
const longDate = (d: Date) => {
  const x = bkk(d);
  return `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
};

const isThai = (s: string) => /[฀-๿]/.test(s);
// ตัดอักขระที่ฟอนต์ไม่มี (อักขระมองไม่เห็นที่ติดมากับข้อมูลนำเข้า) — ขีดแบบยูนิโคดแปลงเป็น "-" ธรรมดา
const clean = (s: string) =>
  s
    .replace(/[‐-―−]/g, "-")
    .replace(/[^\x20-\x7EÀ-ſ฀-๿’]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export type CoachCertificateInput = {
  licenseType: string;
  nameTh: string;
  nameEn: string | null;
  dob: Date | null;
  afcId: string | null;
  issueDate: Date | null;
  expireDate: Date | null;
  certificateNo: string | null;
  photoUrl: string | null;
};

type Fonts = { regular: PDFFont; bold: PDFFont; title: PDFFont; thai: PDFFont };
type Align = "left" | "center";

function writer(page: PDFPage, fonts: Fonts) {
  return (
    value: string,
    o: { x: number; y: number; size: number; font?: keyof Fonts; align?: Align; maxWidth?: number; color?: RGB },
  ) => {
    value = clean(value);
    if (!value) return;
    const font = isThai(value) ? fonts.thai : fonts[o.font ?? "regular"];
    let size = o.size;
    const w = font.widthOfTextAtSize(value, size);
    if (o.maxWidth && w > o.maxWidth) size = (size * o.maxWidth) / w;
    const width = font.widthOfTextAtSize(value, size);
    page.drawText(value, { x: o.align === "center" ? o.x - width / 2 : o.x, y: o.y, size, font, color: o.color ?? NAVY });
  };
}

// รูปแบบ "ครอบเต็มกรอบ" (object-fit: cover) — ตัดส่วนเกินด้วย clipping path
function drawCover(page: PDFPage, image: PDFImage, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.width, h / image.height);
  const dw = image.width * scale;
  const dh = image.height * scale;
  page.pushOperators(pushGraphicsState(), rectangle(x, y, w, h), clip(), endPath());
  // ชิดด้านบนของรูป (หน้าคนมักอยู่ส่วนบน)
  page.drawImage(image, { x: x + (w - dw) / 2, y: y + h - dh, width: dw, height: dh });
  page.pushOperators(popGraphicsState());
}

async function loadPhoto(doc: PDFDocument, url: string | null): Promise<PDFImage | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    // ตรวจชนิดไฟล์จากส่วนหัว (pdf-lib รองรับ JPG/PNG เท่านั้น)
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return await doc.embedJpg(bytes);
    if (bytes[0] === 0x89 && bytes[1] === 0x50) return await doc.embedPng(bytes);
    return null;
  } catch {
    return null;
  }
}

async function setup(kind: "diploma" | "licence", choice?: SignerChoice) {
  const read = (f: string) => readFile(path.join(ASSET_DIR, f));
  const [bg, afc, cc, crest, regular, bold, title, thai, pick] = await Promise.all([
    read("fat-backgrounds.pdf"),
    read("afc-logo.png"),
    read("coaching-convention.png"),
    read("fa-thailand-crest.png"),
    read("fonts/carlito-latin-400-normal.woff"),
    read("fonts/carlito-latin-700-normal.woff"),
    read("fonts/montserrat-latin-800-normal.woff"),
    readFile(path.join(THAI_FONT_DIR, "noto-sans-thai-thai-400-normal.woff")),
    signerPicker(choice),
  ]);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setAuthor(ASSOCIATION);
  // หน้า 0 = พื้นหลังแนวตั้ง (Diploma), หน้า 1 / 2 = พื้นหลังแนวนอน (Licence หน้า/หลัง)
  const backgrounds = await doc.embedPdf(bg, kind === "diploma" ? [0] : [1, 2]);
  const fonts: Fonts = {
    regular: await doc.embedFont(regular, { subset: true }),
    bold: await doc.embedFont(bold, { subset: true }),
    title: await doc.embedFont(title, { subset: true }),
    thai: await doc.embedFont(thai, { subset: true }),
  };
  const images = {
    afc: await doc.embedPng(afc),
    cc: await doc.embedPng(cc),
    crest: await doc.embedPng(crest),
  };
  // ลายเซ็นของใบที่ออกวันนั้น — รูปเดียวกันฝังในไฟล์ครั้งเดียว (พิมพ์ทั้งรุ่น)
  const embedded = new Map<string, PDFImage>();
  const signers = async (date: Date | null) =>
    Promise.all(
      pick(date).map(async (s) => {
        let image = embedded.get(s.key);
        if (!image) embedded.set(s.key, (image = await doc.embedPng(s.png)));
        return { ...s, image };
      }),
    );
  return { doc, backgrounds, fonts, images, signers };
}

// ขนาดลายเซ็นในกรอบ: ไฟล์เดิมใช้ค่าที่จูนไว้ · ลายเซ็นใหม่ย่อให้พอดีกรอบ (scale = ขยายกรอบสำหรับ Licence)
function sigSize(s: Signer & { image: PDFImage }, scale = 1) {
  const img = s.image;
  if (s.tuned) return { width: (img.width / img.height) * s.tuned.height * scale, height: s.tuned.height * scale };
  const k = Math.min((SIG_BOX.width * scale) / img.width, (SIG_BOX.height * scale) / img.height);
  return { width: img.width * k, height: img.height * k };
}

type Ctx = Awaited<ReturnType<typeof setup>>;

const fitWidth = (img: PDFImage, width: number) => ({ width, height: (img.height / img.width) * width });

function displayName(c: CoachCertificateInput) {
  return clean(c.nameEn ?? "") ? clean(c.nameEn!).toUpperCase() : c.nameTh;
}

function levelOf(c: CoachCertificateInput) {
  const level = AFC_LEVELS[c.licenseType];
  if (!level) throw new Error(`ไม่มีแบบใบประกาศ AFC สำหรับระดับ ${c.licenseType}`);
  return level;
}

export async function generateAfcDiplomaPdf(c: CoachCertificateInput, choice?: SignerChoice) {
  const ctx = await setup("diploma", choice);
  ctx.doc.setTitle(`AFC ${levelOf(c)} Diploma — ${displayName(c)}`);
  await drawDiploma(ctx, c);
  return ctx.doc.save();
}

export async function generateAfcLicencePdf(c: CoachCertificateInput, choice?: SignerChoice) {
  const ctx = await setup("licence", choice);
  ctx.doc.setTitle(`AFC ${levelOf(c)} Licence — ${displayName(c)}`);
  await drawLicence(ctx, c);
  return ctx.doc.save();
}

// พิมพ์ทั้งรุ่นเป็นไฟล์เดียว — ใช้ฟอนต์/โลโก้/ลายเซ็นชุดเดียวกันทุกหน้า ไฟล์จึงเล็กกว่ารวมไฟล์ทีละคนมาก
export async function generateAfcBatchPdf(kind: "diploma" | "licence", list: CoachCertificateInput[], title: string, choice?: SignerChoice) {
  const ctx = await setup(kind, choice);
  ctx.doc.setTitle(title);
  // โหลดรูปถ่ายพร้อมกันทั้งรุ่นก่อน (แต่ละรูปรอได้ไม่เกิน 8 วินาที)
  const photos = kind === "licence" ? await Promise.all(list.map((c) => loadPhoto(ctx.doc, c.photoUrl))) : [];
  for (const [i, c] of list.entries()) {
    if (kind === "diploma") await drawDiploma(ctx, c);
    else await drawLicence(ctx, c, photos[i]);
  }
  return ctx.doc.save();
}

async function drawDiploma({ doc, backgrounds, fonts, images, signers }: Ctx, c: CoachCertificateInput) {
  const level = levelOf(c);
  const page = doc.addPage([A4.w, A4.h]);
  page.drawPage(backgrounds[0], { x: 0, y: 0, width: A4.w, height: A4.h });
  const text = writer(page, fonts);

  // โลโก้ AFC + COACHING CONVENTION + ตราสมาคม
  page.drawImage(images.afc, { x: 127.9, y: 695.7, ...fitWidth(images.afc, 114.8) });
  page.drawImage(images.cc, { x: 258.5, y: 691.5, ...fitWidth(images.cc, 148) });
  page.drawImage(images.crest, { x: 439, y: 667.4, ...fitWidth(images.crest, 106.1) });

  text("This is to certify that:", { x: 70.6, y: 569.9, size: 17 });
  text(displayName(c), { x: 72.7, y: 498.9, size: 30, maxWidth: 440 });
  if (c.dob) text(`Born on ${dotDate(c.dob)}`, { x: 75.3, y: 480.3, size: 12.96 });
  text("has successfully completed the", { x: 76, y: 428.5, size: 15 });
  text(ASSOCIATION, { x: 75.3, y: 392.6, size: 33, maxWidth: 440 });
  text(`AFC ${level} Diploma`, { x: 79.2, y: 357.9, size: 27, font: "title", maxWidth: 440 });

  // ลายเซ็น 3 ตำแหน่ง
  const centers = [141, 297.4, 453.7];
  (await signers(c.issueDate)).forEach((s, i) => {
    const cx = centers[i];
    text(s.title, { x: cx, y: 213.9, size: 12, align: "center", maxWidth: 140 });
    const size = sigSize(s);
    page.drawImage(s.image, { x: cx - size.width / 2, y: s.tuned?.bottom ?? SIG_BOX.bottom, ...size });
    page.drawRectangle({ x: cx - 58.5, y: 185, width: 117, height: 1.2, color: LINE });
    text(s.name, { x: cx, y: 148.6, size: 12, align: "center", maxWidth: 150 });
  });

  // ล่างซ้าย: สถานที่-วันที่ / เลขที่ใบประกาศ / AFC ID
  const lines = [c.issueDate ? `${PLACE}, ${longDate(c.issueDate)}` : PLACE, c.certificateNo ?? "", c.afcId ?? ""].filter((l) => clean(l));
  lines.forEach((l, i) => text(l, { x: 73.5, y: 78.9 - i * 16.8, size: 12.96 }));
}

// preloaded: รูปที่โหลดไว้แล้ว (พิมพ์ทั้งรุ่น) — undefined = โหลดเองจาก photoUrl
async function drawLicence({ doc, backgrounds, fonts, images, signers }: Ctx, c: CoachCertificateInput, preloaded?: PDFImage | null) {
  const level = levelOf(c);
  const L = { w: A4.h, h: A4.w };

  // ---------- หน้า (รูป + ข้อมูล) ----------
  const front = doc.addPage([L.w, L.h]);
  front.drawPage(backgrounds[0], { x: 0, y: 0, width: L.w, height: L.h });
  const t1 = writer(front, fonts);
  front.drawImage(images.afc, { x: 170.8, y: 438.1, ...fitWidth(images.afc, 136.5) });
  front.drawImage(images.cc, { x: 326, y: 435.5, ...fitWidth(images.cc, 172) });
  front.drawImage(images.crest, { x: 565.1, y: 416, ...fitWidth(images.crest, 106.4) });

  const cx = L.w / 2;
  t1(`${ASSOCIATION} Award`, { x: cx, y: 338.7, size: 45, align: "center", maxWidth: 760 });
  t1(`AFC ${level} License`, { x: cx, y: 287.7, size: 40, font: "title", align: "center", maxWidth: 720 });

  // รูปถ่าย (ไม่มีรูป/รูปชนิดที่ไม่รองรับ → กรอบเทาพร้อมข้อความ)
  const photo = preloaded === undefined ? await loadPhoto(doc, c.photoUrl) : preloaded;
  const P = { x: 76, y: 53.9, w: 150, h: 195.6 };
  if (photo) drawCover(front, photo, P.x, P.y, P.w, P.h);
  else {
    front.drawRectangle({ x: P.x, y: P.y, width: P.w, height: P.h, color: rgb(0.72, 0.73, 0.78) });
    t1("Photo", { x: P.x + P.w / 2, y: P.y + P.h / 2 - 5, size: 13, align: "center", color: rgb(1, 1, 1) });
  }

  const ix = 420;
  t1(displayName(c), { x: ix, y: 212.2, size: 28, align: "center", maxWidth: 380, color: INK });
  if (c.dob) t1(`Birth date: ${dotDate(c.dob)}`, { x: ix, y: 160.3, size: 16, align: "center", color: INK });
  if (c.certificateNo) t1(c.certificateNo, { x: ix, y: 91.6, size: 17, align: "center", color: INK });
  if (c.afcId) t1(`AFC ID: ${c.afcId}`, { x: ix, y: 72.7, size: 15, align: "center", color: INK });
  if (c.expireDate) t1(`Valid until: ${dotDate(c.expireDate)}`, { x: ix, y: 53.7, size: 15, align: "center", color: INK });

  // ---------- หลัง (ข้อความรับรอง + ลายเซ็น) ----------
  const back = doc.addPage([L.w, L.h]);
  back.drawPage(backgrounds[1], { x: 0, y: 0, width: L.w, height: L.h });
  const t2 = writer(back, fonts);
  [
    `The holder of this AFC ${level} licence is authorised to coach, in accordance with the`,
    `AFC Coaching Convention, on the territory of ${ASSOCIATION}, as well as`,
    "within all other associations which have signed the AFC Coaching Convention.",
    "This licence may not be transferred to a third party.",
  ].forEach((line, i) => t2(line, { x: cx, y: 452 - i * 19.2, size: 15.5, align: "center", maxWidth: 690, color: INK }));

  const centers = [206, 420.6, 636];
  (await signers(c.issueDate)).forEach((s, i) => {
    const sx = centers[i];
    t2(s.title, { x: sx, y: 286, size: 15, font: "bold", align: "center", maxWidth: 200 });
    const size = s.tuned ? fitWidth(s.image, s.tuned.width * 1.15) : sigSize(s, 1.15);
    back.drawImage(s.image, { x: sx - size.width / 2, y: 231, ...size });
    back.drawRectangle({ x: sx - 69, y: 234.6, width: 138, height: 1.4, color: LINE });
    t2(s.name, { x: sx, y: 203.7, size: 15, font: "bold", align: "center", maxWidth: 200 });
  });
}
