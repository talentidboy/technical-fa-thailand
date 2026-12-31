"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { audit, changedFields } from "@/lib/audit";
import { saveUploadedPhoto } from "@/lib/upload";
import { requireAcademy, EDITABLE_STATUSES, OPEN_STATUSES } from "@/lib/academy/portal";
import { currentLicence, isLevel, levelRank, licenceState, parseFormDate, LEVEL_META, type AcademyLevel } from "@/lib/academy";
import { criteriaList } from "@/lib/academy/criteria";
import { autoChecks, LICENCE_RANK, POSITIONS, STAFF_ROLES, TECH_ROLES } from "@/lib/academy/checks";
import { docsEnabled, removeStoredDocument, storeDocument } from "@/lib/academy/docs";
import { loadCheckData } from "@/lib/academy/data";
import { answersFromForm, encodeAnswers, evidenceStates, inputSpec, isRowFile, rowFileIds, type Answers, type InputSpec, type Row, type RowFile } from "@/lib/academy/inputs";
import { coachName } from "@/lib/coach/name";
import type { FormResult } from "@/components/ui/ResultForm";

type Ctx = Awaited<ReturnType<typeof requireAcademy>>;

async function attempt(fn: (ctx: Ctx) => Promise<void>): Promise<FormResult> {
  try {
    const ctx = await requireAcademy();
    await fn(ctx);
    revalidatePath("/academies", "layout");
    updateTag("public"); // หน้า /academies และ /technical อ่านผ่าน publicDb
    return { ok: true };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: err instanceof Error ? err.message : "บันทึกไม่สำเร็จ" };
  }
}

const text = (fd: FormData, key: string) =>
  String(fd.get(key) ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
const optional = (fd: FormData, key: string) => text(fd, key) || null;
const idOf = (fd: FormData, key = "id") => {
  const id = Number(fd.get(key));
  if (!Number.isInteger(id) || id <= 0) throw new Error("ไม่พบรายการ");
  return id;
};
const fileOf = (fd: FormData, key: string) => {
  const f = fd.get(key);
  return f instanceof File && f.size > 0 ? f : null;
};

// ===================== ข้อมูลอคาเดมี =====================
export async function updateProfile(formData: FormData) {
  return attempt(async ({ user, member }) => {
    const before = member.academy;
    const nameEn = text(formData, "nameEn");
    if (!nameEn) throw new Error("กรุณากรอกชื่ออคาเดมี (ภาษาอังกฤษ)");
    const email = optional(formData, "email");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("อีเมลไม่ถูกต้อง");
    const website = optional(formData, "website");
    if (website && !/^https?:\/\/\S+$/i.test(website)) throw new Error("เว็บไซต์ต้องขึ้นต้นด้วย http:// หรือ https://");
    if (!before.logoUrl && !fileOf(formData, "logo")) throw new Error("กรุณาใส่โลโก้อคาเดมี");
    const logo = await saveUploadedPhoto(fileOf(formData, "logo"));
    const data = {
      nameEn,
      nameTh: optional(formData, "nameTh"),
      province: optional(formData, "province"),
      address: optional(formData, "address"),
      parentClub: optional(formData, "parentClub"),
      contactName: optional(formData, "contactName"),
      phone: optional(formData, "phone"),
      email,
      website,
      logoUrl: logo ?? before.logoUrl,
    };
    await prisma.academy.update({ where: { id: before.id }, data });
    const changes = changedFields(before, data);
    if (Object.keys(changes).length)
      await audit(user.email, "ACADEMY_UPDATE", { summary: `อคาเดมีแก้ไขข้อมูลเอง (${Object.keys(changes).join(", ")})`, details: { academyId: before.id, changes } });
  });
}

// ===================== บุคลากร =====================
// ผูกกับฐานข้อมูลผู้ฝึกสอนด้วย AFC ID หรือเลขที่ใบอนุญาต (ต้องตรงทั้งค่า — ไม่เปิดให้ค้นรายชื่อผู้ฝึกสอนทั้งหมด)
// เทียบโดยไม่สนตัวพิมพ์ เว้นวรรค ขีด และปีท้ายเลข Intro: ใบเซอร์พิมพ์ "INTRO.4791/2024" แต่ฐานข้อมูลเก็บ "Intro.4791"
const refKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/^(\s*intr[a-z]*[\s.]*\d+)\s*\/\s*\d{4}\s*$/, "$1")
    .replace(/[^0-9a-z]/g, "");

async function findCoach(ref: string) {
  const key = refKey(ref);
  const digits = ref.match(/\d+/g)?.sort((a, b) => b.length - a.length)[0];
  const include = { licenseRecords: true };
  const exact = await prisma.coach.findUnique({ where: { afcId: ref }, include });
  if (exact) return exact;
  if (!digits || !key) return null;
  const [coaches, records] = await Promise.all([
    prisma.coach.findMany({ where: { afcId: { contains: digits } }, select: { id: true, afcId: true } }),
    prisma.licenseRecord.findMany({ where: { certificateNo: { contains: digits } }, select: { coachId: true, certificateNo: true } }),
  ]);
  const ids = new Set(coaches.filter((c) => c.afcId && refKey(c.afcId) === key).map((c) => c.id));
  if (!ids.size) for (const r of records) if (r.certificateNo && refKey(r.certificateNo) === key) ids.add(r.coachId);
  if (ids.size > 1) throw new Error("เลขที่ใบอนุญาตนี้ตรงกับผู้ฝึกสอนมากกว่า 1 คนในฐานข้อมูล — กรุณากรอก AFC ID แทน");
  const [id] = ids;
  return id ? prisma.coach.findUnique({ where: { id }, include }) : null;
}

// existing = ตอนแก้ไข: ไม่กรอก AFC ID ใหม่ = คงการผูกเดิมไว้ (เว้นแต่ติ๊กยกเลิกการผูก)
// ไม่พบในฐานข้อมูล แต่มีใบเซอร์จริง → เพิ่มได้โดยแนบใบเซอร์ (สถานะ "รอสมาคมฯ ตรวจใบเซอร์")
async function readStaff(formData: FormData, existing: { coachId: number | null; certificateNo: string | null; docs: number } = { coachId: null, certificateNo: null, docs: 0 }) {
  const role = text(formData, "role");
  if (!(role in STAFF_ROLES)) throw new Error("กรุณาเลือกหน้าที่");
  const licence = optional(formData, "licence");
  if (licence && !(licence in LICENCE_RANK) && licence !== "OTHER") throw new Error("ระดับใบอนุญาตไม่ถูกต้อง");
  const ref = text(formData, "coachRef");
  let coachId: number | null = formData.get("unlinkCoach") === "on" ? null : existing.coachId;
  let certificateNo = existing.certificateNo;
  const certificate = fileOf(formData, "certificate");
  if (certificate && !docsEnabled()) throw new Error("ระบบแนบเอกสารยังไม่เปิดใช้งาน — บันทึกโดยไม่แนบไฟล์ไว้ก่อน แล้วแนบภายหลัง");
  let name = text(formData, "name");
  if (ref) {
    const coach = await findCoach(ref);
    if (coach) {
      coachId = coach.id;
      certificateNo = null;
      name ||= coachName(coach);
    } else {
      if (!name || !licence || (docsEnabled() && !certificate && !existing.docs))
        throw new Error(`ไม่พบผู้ฝึกสอนจาก AFC ID / เลขที่ใบอนุญาตนี้ในฐานข้อมูลของสมาคมฯ — ถ้ามีใบเซอร์จริง ให้กรอกชื่อ-สกุล เลือกระดับใบอนุญาต${docsEnabled() ? " และแนบรูปใบเซอร์" : ""} แล้วบันทึกอีกครั้ง สมาคมฯ จะตรวจให้`);
      coachId = null;
      certificateNo = ref.slice(0, 100);
    }
  }
  if (!name) throw new Error("กรุณากรอกชื่อ-สกุล");
  const ages = [...new Set(formData.getAll("ageGroups").map(Number))].filter((n) => Number.isInteger(n) && n >= 6 && n <= 23).sort((a, b) => a - b);
  const data = {
    name,
    role,
    licence,
    coachId,
    certificateNo,
    ageGroups: TECH_ROLES.includes(role) && ages.length ? ages.join(",") : null,
    phone: optional(formData, "phone"),
    email: optional(formData, "email"),
    note: optional(formData, "note"),
  };
  return { data, certificate };
}

async function saveCertificate(file: File | null, staffId: number, academyId: number, uploadedBy: string) {
  if (!file) return;
  const doc = await storeDocument(file, academyId);
  await prisma.academyDocument.create({ data: { academyId, staffId, uploadedBy, ...doc } });
}

export async function addStaff(formData: FormData) {
  return attempt(async ({ user, member }) => {
    const { data, certificate } = await readStaff(formData);
    const staff = await prisma.academyStaff.create({ data: { academyId: member.academyId, ...data } });
    try {
      await saveCertificate(certificate, staff.id, member.academyId, user.email);
    } catch (err) {
      // แนบใบเซอร์ไม่สำเร็จ → ไม่เพิ่มรายชื่อค้างไว้ (กดบันทึกใหม่จะได้ไม่ซ้ำ)
      await prisma.academyStaff.delete({ where: { id: staff.id } });
      throw err;
    }
  });
}

export async function updateStaff(formData: FormData) {
  return attempt(async ({ user, member }) => {
    const id = idOf(formData);
    const staff = await prisma.academyStaff.findFirst({ where: { id, academyId: member.academyId }, include: { _count: { select: { documents: true } } } });
    if (!staff) throw new Error("ไม่พบรายการ");
    const { data, certificate } = await readStaff(formData, { coachId: staff.coachId, certificateNo: staff.certificateNo, docs: staff._count.documents });
    await saveCertificate(certificate, id, member.academyId, user.email);
    await prisma.academyStaff.update({ where: { id }, data });
  });
}

export async function deleteStaff(formData: FormData) {
  return attempt(async ({ member }) => {
    const staff = await prisma.academyStaff.findFirst({ where: { id: idOf(formData), academyId: member.academyId }, include: { documents: true } });
    if (!staff) return;
    await prisma.academyStaff.delete({ where: { id: staff.id } });
    for (const d of staff.documents) await removeStoredDocument(d.fileKey);
  });
}

// ===================== ทีม / ผู้เล่น =====================
function readTeam(formData: FormData) {
  const ageGroup = Number(text(formData, "ageGroup"));
  if (!Number.isInteger(ageGroup) || ageGroup < 6 || ageGroup > 23) throw new Error("กรุณาเลือกรุ่นอายุ");
  const gender = text(formData, "gender") || "MIXED";
  if (!["BOYS", "GIRLS", "MIXED"].includes(gender)) throw new Error("ประเภททีมไม่ถูกต้อง");
  return { name: text(formData, "name") || `U${ageGroup}`, ageGroup, gender, note: optional(formData, "note") };
}

export async function addTeam(formData: FormData) {
  return attempt(async ({ member }) => {
    await prisma.academyTeam.create({ data: { academyId: member.academyId, ...readTeam(formData) } });
  });
}

export async function updateTeam(formData: FormData) {
  return attempt(async ({ member }) => {
    const id = idOf(formData);
    if (!(await prisma.academyTeam.findFirst({ where: { id, academyId: member.academyId } }))) throw new Error("ไม่พบทีม");
    await prisma.academyTeam.update({ where: { id }, data: readTeam(formData) });
  });
}

export async function deleteTeam(formData: FormData): Promise<FormResult> {
  const res = await attempt(async ({ member }) => {
    await prisma.academyTeam.deleteMany({ where: { id: idOf(formData), academyId: member.academyId } });
  });
  if (res.ok) redirect("/academies/portal/teams");
  return res;
}

// ยืนยันความยินยอมของผู้ปกครองก่อนเริ่มกรอกข้อมูลผู้เล่น (PDPA) — บันทึกครั้งเดียวต่ออคาเดมี
export async function givePlayerConsent(formData: FormData) {
  return attempt(async ({ user, member }) => {
    if (formData.get("consent") !== "on") throw new Error("กรุณาติ๊กยืนยัน");
    await prisma.academy.update({ where: { id: member.academyId }, data: { playerConsentAt: new Date(), playerConsentBy: user.email } });
  });
}

async function readPlayer(formData: FormData) {
  const firstName = text(formData, "firstName");
  const lastName = text(formData, "lastName");
  if (!firstName || !lastName) throw new Error("กรุณากรอกชื่อและนามสกุล");
  const position = text(formData, "position");
  if (!(position in POSITIONS)) throw new Error("กรุณาเลือกตำแหน่ง");
  const birthRaw = text(formData, "birthDate");
  const birthDate = birthRaw ? parseFormDate(birthRaw) : null;
  if (birthRaw && !birthDate) throw new Error("วันเกิดไม่ถูกต้อง");
  if (birthDate && birthDate > new Date()) throw new Error("วันเกิดต้องไม่เป็นวันในอนาคต");
  const shirt = text(formData, "shirtNo");
  const shirtNo = shirt ? Number(shirt) : null;
  if (shirtNo !== null && (!Number.isInteger(shirtNo) || shirtNo < 1 || shirtNo > 99)) throw new Error("เบอร์เสื้อต้องเป็น 1–99");
  return { firstName, lastName, nickname: optional(formData, "nickname"), birthDate, position, shirtNo };
}

async function ownTeam(teamId: number, academyId: number) {
  const team = await prisma.academyTeam.findFirst({ where: { id: teamId, academyId }, include: { academy: { select: { playerConsentAt: true } } } });
  if (!team) throw new Error("ไม่พบทีม");
  if (!team.academy.playerConsentAt) throw new Error("กรุณายืนยันความยินยอมของผู้ปกครองก่อนกรอกข้อมูลผู้เล่น");
  return team;
}

export async function addPlayer(formData: FormData) {
  return attempt(async ({ member }) => {
    const team = await ownTeam(idOf(formData, "teamId"), member.academyId);
    await prisma.academyPlayer.create({ data: { teamId: team.id, ...(await readPlayer(formData)) } });
  });
}

export async function updatePlayer(formData: FormData) {
  return attempt(async ({ member }) => {
    const id = idOf(formData);
    const player = await prisma.academyPlayer.findFirst({ where: { id, team: { academyId: member.academyId } } });
    if (!player) throw new Error("ไม่พบผู้เล่น");
    await ownTeam(player.teamId, member.academyId);
    await prisma.academyPlayer.update({ where: { id }, data: await readPlayer(formData) });
  });
}

export async function deletePlayer(formData: FormData) {
  return attempt(async ({ member }) => {
    await prisma.academyPlayer.deleteMany({ where: { id: idOf(formData), team: { academyId: member.academyId } } });
  });
}

// ===================== ใบสมัคร =====================
// ชนิดของใบสมัครเทียบกับใบอนุญาตที่มีผลอยู่ตอนนี้ (ขอต่ำกว่าระดับที่มีอยู่ไม่ได้)
function applicationKind(level: AcademyLevel, licences: Parameters<typeof currentLicence>[0]) {
  const current = currentLicence(licences);
  const state = licenceState(current, new Date());
  const holding = current && state !== "revoked" && state !== "expired" && isLevel(current.level) ? current.level : null;
  if (holding && levelRank(level) < levelRank(holding)) throw new Error(`ระดับที่ขอต่ำกว่าระดับปัจจุบัน (${LEVEL_META[holding].label})`);
  return !holding ? "NEW" : level === holding ? "RENEWAL" : "UPGRADE";
}

export async function createApplication(formData: FormData): Promise<FormResult> {
  let newId = 0;
  const res = await attempt(async ({ user, member }) => {
    const level = text(formData, "level");
    if (!isLevel(level)) throw new Error("กรุณาเลือกระดับที่ต้องการขอ");
    const academy = await prisma.academy.findUnique({ where: { id: member.academyId }, include: { licences: true, applications: { select: { id: true, level: true, status: true } } } });
    if (!academy) throw new Error("ไม่พบอคาเดมี");
    // กรอกหลายระดับพร้อมกันได้ ระดับละ 1 ใบ — ระดับที่เริ่มไว้แล้วเปิดใบเดิมที่กรอกค้างไว้
    const existing = academy.applications.find((a) => a.level === level && OPEN_STATUSES.includes(a.status));
    if (existing) {
      newId = existing.id;
      return;
    }
    const kind = applicationKind(level, academy.licences);
    const app = await prisma.academyApplication.create({
      data: { academyId: academy.id, kind, level, evidence: { create: criteriaList(level).map((c) => ({ criterion: c.code })) } },
    });
    newId = app.id;
    await audit(user.email, "ACADEMY_APPLICATION", { summary: `เริ่มใบสมัคร ${LEVEL_META[level].label} (${kind})`, details: { academyId: academy.id, applicationId: app.id } });
  });
  if (res.ok) redirect(`/academies/portal/applications/${newId}`);
  return res;
}

async function editableEvidence(evidenceId: number, academyId: number) {
  const ev = await prisma.academyEvidence.findFirst({ where: { id: evidenceId, application: { academyId } }, include: { application: true } });
  if (!ev) throw new Error("ไม่พบรายการ");
  if (!EDITABLE_STATUSES.includes(ev.application.status)) throw new Error("ใบสมัครนี้ส่งแล้ว แก้ไขไม่ได้ระหว่างรอตรวจ");
  return ev;
}

// อัปโหลดไฟล์ของแถวในข้อ (บัตรประชาชน / ใบรับรอง) — ผูกกับแถวเมื่อกดบันทึกข้อนั้น (saveEvidence)
export async function uploadRowFile(formData: FormData): Promise<{ ok: true; file: RowFile } | { ok: false; error: string }> {
  try {
    const { user, member } = await requireAcademy();
    const ev = await editableEvidence(idOf(formData), member.academyId);
    const file = fileOf(formData, "file");
    if (!file) throw new Error("กรุณาเลือกไฟล์");
    const stored = await storeDocument(file, member.academyId);
    const doc = await prisma.academyDocument.create({ data: { academyId: member.academyId, evidenceId: ev.id, uploadedBy: user.email, ...stored } });
    return { ok: true, file: { id: doc.id, name: doc.fileName } };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: err instanceof Error ? err.message : "อัปโหลดไม่สำเร็จ" };
  }
}

// ตรวจแถวก่อนบันทึก: ไฟล์ต้องเป็นของข้อนี้จริง · รหัส Talent ID ต้องมีอยู่และชื่อตรงกัน
async function checkRows(spec: Extract<InputSpec, { mode: "form" }>, answers: Answers, evidenceId: number) {
  const rowFields = spec.fields.filter((f) => f.type === "rows");
  if (!rowFields.length) return;
  const docs = new Map((await prisma.academyDocument.findMany({ where: { evidenceId }, select: { id: true, fileName: true } })).map((d) => [d.id, d.fileName]));
  const squash = (s: string) => s.replace(/\s+/g, "").toLowerCase();
  for (const f of rowFields) {
    for (const [i, row] of ((answers[f.key] as Row[] | undefined) ?? []).entries()) {
      for (const c of f.cols) {
        const v = row[c.key];
        if (c.kind === "file" && isRowFile(v)) {
          const fileName = docs.get(v.id);
          if (fileName) row[c.key] = { id: v.id, name: fileName };
          else delete row[c.key];
        } else if (c.kind === "tid" && typeof v === "string") {
          const player = await prisma.talentPlayer.findUnique({ where: { code: v }, select: { firstName: true, lastName: true } });
          const name = squash(String(row.name ?? ""));
          // ข้อความเดียวกันทั้งไม่มีรหัสและชื่อไม่ตรง — ไม่เปิดเผยว่ารหัสเป็นของใคร
          if (!player || !name.endsWith(squash(player.firstName + player.lastName))) throw new Error(`${f.item} ${i + 1}: ไม่พบ Talent ID ${v} หรือชื่อไม่ตรงกับในระบบ`);
        }
      }
    }
  }
}

export async function saveEvidence(formData: FormData) {
  return attempt(async ({ user, member }) => {
    const ev = await editableEvidence(idOf(formData), member.academyId);
    if (!isLevel(ev.application.level)) throw new Error("ไม่พบระดับของใบสมัคร");
    // รูปแบบของข้อ: กรอกข้อมูล → เก็บคำตอบตามช่อง (JSON) · แนบไฟล์/ระบบตรวจ → ไฟล์ + คำอธิบาย
    const spec = inputSpec(ev.criterion, ev.application.level);
    let note = optional(formData, "note");
    if (spec.mode === "form") {
      const answers = answersFromForm(spec, formData);
      await checkRows(spec, answers, ev.id);
      note = Object.keys(answers).length ? encodeAnswers(answers) : null;
    }
    const files = spec.mode === "file" || (spec.mode === "form" && spec.files) ? formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0) : [];
    if (files.length && !docsEnabled()) throw new Error("ระบบแนบเอกสารยังไม่พร้อมใช้งาน — กรอกคำอธิบายไว้ก่อน แล้วแนบภายหลัง");
    // อัปโหลดทุกไฟล์พร้อมกัน แล้วบันทึกรายการไฟล์ครั้งเดียว (เดิมทีละไฟล์) — ไฟล์ที่สำเร็จเก็บไว้ ไฟล์ที่ล้มแจ้งข้อความเดิม
    const results = await Promise.allSettled(files.map((f) => storeDocument(f, member.academyId)));
    const stored = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    if (stored.length) {
      await prisma.academyDocument.createMany({ data: stored.map((d) => ({ academyId: member.academyId, evidenceId: ev.id, uploadedBy: user.email, ...d })) });
    }
    const failedUpload = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
    if (failedUpload) throw failedUpload.reason;
    await prisma.academyEvidence.update({ where: { id: ev.id }, data: { note } });
    // ไฟล์ที่เคยอยู่ในแถวแต่ถูกเอาออกหรือลบแถวแล้ว → ลบทิ้ง (เช่น รูปบัตรประชาชน)
    const kept = new Set(rowFileIds(spec, note));
    const gone = rowFileIds(spec, ev.note).filter((x) => !kept.has(x));
    if (gone.length) {
      const old = await prisma.academyDocument.findMany({ where: { id: { in: gone }, evidenceId: ev.id } });
      await prisma.academyDocument.deleteMany({ where: { id: { in: old.map((d) => d.id) } } });
      for (const d of old) await removeStoredDocument(d.fileKey);
    }
  });
}

export async function deleteDocument(formData: FormData) {
  return attempt(async ({ member }) => {
    const doc = await prisma.academyDocument.findFirst({ where: { id: idOf(formData), academyId: member.academyId } });
    if (!doc) throw new Error("ไม่พบเอกสาร");
    if (doc.evidenceId) {
      const ev = await editableEvidence(doc.evidenceId, member.academyId);
      if (isLevel(ev.application.level) && rowFileIds(inputSpec(ev.criterion, ev.application.level), ev.note).includes(doc.id)) throw new Error("ไฟล์นี้อยู่ในรายการของข้อ — เอาออกจากแถวนั้นแล้วกดบันทึก");
    }
    await prisma.academyDocument.delete({ where: { id: doc.id } });
    await removeStoredDocument(doc.fileKey);
  });
}

export async function submitApplication(formData: FormData) {
  return attempt(async ({ user, member }) => {
    const app = await prisma.academyApplication.findFirst({
      where: { id: idOf(formData), academyId: member.academyId },
      include: { evidence: { include: { _count: { select: { documents: true } } } } },
    });
    if (!app) throw new Error("ไม่พบใบสมัคร");
    if (!EDITABLE_STATUSES.includes(app.status)) throw new Error("ใบสมัครนี้ส่งแล้ว");
    if (!isLevel(app.level)) throw new Error("ไม่พบระดับของใบสมัคร");
    const level = app.level;
    // กรอกได้หลายใบ แต่ให้สมาคมฯ ตรวจทีละใบ — กันอนุมัติสองระดับทับกัน
    const inReview = await prisma.academyApplication.findFirst({ where: { academyId: member.academyId, status: "SUBMITTED" }, select: { level: true } });
    if (inReview) throw new Error(`สมาคมฯ กำลังตรวจใบสมัคร ${LEVEL_META[inReview.level as AcademyLevel]?.label} อยู่ — ส่งใบนี้ได้หลังทราบผล ข้อมูลที่กรอกไว้ยังอยู่`);
    // ใบร่างอาจเริ่มไว้ก่อนได้ใบอนุญาตใหม่ → คิดชนิดใหม่ตอนส่ง
    const kind = applicationKind(level, await prisma.academyLicence.findMany({ where: { academyId: member.academyId } }));
    // ส่งได้เมื่อกรอกครบทุกข้อเท่านั้น: ช่องบังคับครบ · ข้อแบบแนบไฟล์มีไฟล์ · ข้อที่ระบบตรวจ ข้อมูลบุคลากร/ทีมผ่านเกณฑ์
    const check = await loadCheckData(member.academyId);
    const states = evidenceStates(level, app.evidence.map((e) => ({ criterion: e.criterion, note: e.note, docCount: e._count.documents })), autoChecks(level, check.staff, check.teams), docsEnabled());
    const missing = [...states].filter(([, x]) => !x.state.filled).map(([code]) => code).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (missing.length) throw new Error(`ต้องกรอกให้ครบทุกข้อจึงจะส่งได้ — ยังไม่ได้กรอกหรือยังไม่ครบ ${missing.length} ข้อ: ${missing.join(", ")}`);
    if (!member.academy.logoUrl) throw new Error("กรุณาใส่โลโก้อคาเดมีก่อนส่ง — ที่เมนู ภาพรวม › ข้อมูลอคาเดมี");
    await prisma.$transaction([
      // ข้อที่เคยถูกขอให้แก้ → กลับไปรอตรวจใหม่
      prisma.academyEvidence.updateMany({ where: { applicationId: app.id, status: { in: ["FIX", "FAIL"] } }, data: { status: "PENDING" } }),
      prisma.academyApplication.update({ where: { id: app.id }, data: { status: "SUBMITTED", submittedAt: new Date(), kind } }),
    ]);
    await audit(user.email, "ACADEMY_APPLICATION", {
      summary: `ส่งใบสมัคร ${LEVEL_META[level].label}${app.status === "NEEDS_FIX" ? " (ส่งแก้ไข)" : ""}`,
      details: { academyId: member.academyId, applicationId: app.id },
    });
  });
}

export async function deleteDraft(formData: FormData): Promise<FormResult> {
  const res = await attempt(async ({ member }) => {
    const app = await prisma.academyApplication.findFirst({ where: { id: idOf(formData), academyId: member.academyId, status: "DRAFT" }, include: { evidence: { include: { documents: true } } } });
    if (!app) throw new Error("ลบได้เฉพาะใบสมัครที่ยังไม่ได้ส่ง");
    await prisma.academyApplication.delete({ where: { id: app.id } });
    for (const d of app.evidence.flatMap((e) => e.documents)) await removeStoredDocument(d.fileKey);
  });
  if (res.ok) redirect("/academies/portal/applications");
  return res;
}

// ===================== การแจ้งเตือน =====================
export async function markNoticesRead() {
  return attempt(async ({ member }) => {
    await prisma.academyNotice.updateMany({ where: { academyId: member.academyId, readAt: null }, data: { readAt: new Date() } });
  });
}
