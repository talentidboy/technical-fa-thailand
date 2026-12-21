"use server";

import crypto from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { destroySession, hashPassword, requireFaUser } from "@/lib/auth";
import { changeOwnPassword, type PasswordState } from "@/lib/auth/password-change";
import { audit } from "@/lib/audit";
import { saveUploadedPhoto } from "@/lib/upload";
import type { FormResult } from "@/components/ui/ResultForm";
import { sanitizeDoc, safeHref, safeImage, type Field } from "@/lib/fa-cms/fields";
import { FA_DOCS, MAX_HERO, MAX_HIGHLIGHTS, NEWS_CATEGORIES, TEAM_FIELDS, isDocKey } from "@/lib/fa-cms/docs";
import { baseTeam, docDefault } from "@/lib/fa-cms/defaults";
import { FA_TAG } from "@/lib/fa-cms/store";
import type { FaBlock } from "@/lib/fa-articles";

// งานบันทึกทั้งหมดของหลังบ้านเว็บ FA Thailand — ทุกงานตรวจสิทธิ์ (ADMIN / FA_STAFF) ก่อนเสมอ
// บันทึกแล้ว: ล้างแคชแท็ก "fa" + ทุกหน้า → หน้าเว็บสาธารณะแสดงข้อมูลใหม่ทันที

const fail = (error: string): FormResult => ({ ok: false, error });

function refresh() {
  updateTag(FA_TAG);
  revalidatePath("/", "layout");
}

// ---------- เนื้อหา (fa_content) ----------

function docSpec(key: string): { fields: Field[]; title: string; fallback: Record<string, unknown> } | null {
  if (isDocKey(key)) return { fields: FA_DOCS[key].fields, title: FA_DOCS[key].title, fallback: docDefault(key) };
  if (key.startsWith("team:")) {
    const t = baseTeam(key.slice(5));
    if (t) return { fields: TEAM_FIELDS, title: `ทีม ${t.short}`, fallback: {} };
  }
  return null;
}

export async function saveFaDoc(key: string, raw: unknown): Promise<FormResult> {
  const user = await requireFaUser();
  const spec = docSpec(key);
  if (!spec) return fail("ไม่พบหัวข้อนี้");
  const data = sanitizeDoc(spec.fields, raw);

  // สภากรรมการ: จำนวนกลุ่มและรหัสกลุ่มคงเดิม (หน้าเว็บจัดวางตามกลุ่ม)
  if (key === "board") {
    const def = spec.fallback.groups as { key: string }[];
    const groups = data.groups as { key: string }[];
    if (groups.length !== def.length) return fail("จำนวนกลุ่มของสภากรรมการต้องเท่าเดิม");
    groups.forEach((g, i) => (g.key = def[i].key));
    if (!(groups[0] as { members?: unknown[] }).members?.length) return fail("ต้องมีชื่อนายกสมาคมฯ ในกลุ่มแรก");
  }
  if (key === "menu" && (data.items as unknown[]).length === 0) return fail("ต้องมีเมนูอย่างน้อย 1 รายการ");
  if (key === "contact" && (!data.address || !data.phone || !data.email)) return fail("กรอกที่อยู่ โทรศัพท์ และอีเมลให้ครบ");

  const json = data as Prisma.InputJsonValue;
  await prisma.faContent.upsert({ where: { key }, create: { key, data: json, updatedBy: user.email }, update: { data: json, updatedBy: user.email } });
  await audit(user.email, "FA_CONTENT_UPDATE", { summary: `แก้ไข${spec.title} (เว็บ FA Thailand)`, details: { key } });
  refresh();
  return { ok: true };
}

// คืนค่าเริ่มต้น = ลบแถวที่บันทึกไว้ กลับไปใช้ข้อมูลเดิมในโค้ด
export async function resetFaDoc(key: string): Promise<FormResult> {
  const user = await requireFaUser();
  const spec = docSpec(key);
  if (!spec) return fail("ไม่พบหัวข้อนี้");
  await prisma.faContent.deleteMany({ where: { key } });
  await audit(user.email, "FA_CONTENT_RESET", { summary: `คืนค่าเริ่มต้น${spec.title} (เว็บ FA Thailand)`, details: { key } });
  refresh();
  return { ok: true, message: "คืนค่าเริ่มต้นแล้ว" };
}

// ---------- อัปโหลดรูป (ใช้ทุกฟอร์ม) ----------

export async function uploadFaImage(fd: FormData): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  await requireFaUser();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "ไม่ได้เลือกไฟล์" };
  try {
    const url = await saveUploadedPhoto(file);
    return url ? { ok: true, url } : { ok: false, error: "อัปโหลดไม่สำเร็จ" };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "อัปโหลดไม่สำเร็จ" };
  }
}

// ---------- ข่าว (fa_news) ----------

export type NewsInput = {
  id?: number;
  title: string;
  category: string;
  date: string;
  coverUrl: string | null;
  coverW: number | null;
  coverH: number | null;
  linkUrl: string | null;
  blocks: unknown[];
  highlight: boolean;
  heroSlide: boolean;
  published: boolean;
};

// เนื้อข่าว: ย่อหน้าที่มีบรรทัดว่างคั่นถูกแยกเป็นหลายย่อหน้า (วางข้อความยาวทีเดียวได้) · ภาพต้องเป็นลิงก์ที่ปลอดภัย
function cleanBlocks(raw: unknown[]): FaBlock[] {
  const out: FaBlock[] = [];
  for (const b of Array.isArray(raw) ? raw.slice(0, 400) : []) {
    if (!b || typeof b !== "object") continue;
    const o = b as Record<string, unknown>;
    if (typeof o.p === "string") {
      for (const part of o.p.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
        const t = part.trim().slice(0, 20000);
        if (t) out.push({ p: t });
      }
    } else if (typeof o.h === "string") {
      const t = o.h.trim().slice(0, 500);
      if (t) out.push({ h: t });
    } else if (o.img && typeof o.img === "object") {
      const i = o.img as Record<string, unknown>;
      const src = safeImage(i.src);
      if (src) out.push({ img: { src, w: Math.max(1, Math.round(Number(i.w) || 1600)), h: Math.max(1, Math.round(Number(i.h) || 900)) } });
    } else if (Array.isArray(o.tags)) {
      const tags = o.tags.map((t) => String(t).trim().replace(/^#/, "")).filter(Boolean).slice(0, 30);
      if (tags.length) out.push({ tags });
    }
  }
  return out;
}

const SLUG_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
async function newSlug() {
  for (;;) {
    const slug = Array.from(crypto.randomBytes(5), (b) => SLUG_CHARS[b % SLUG_CHARS.length]).join("");
    if (!(await prisma.faNews.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
}

async function overLimit(flag: "highlight" | "heroSlide", exceptId?: number) {
  const n = await prisma.faNews.count({ where: { [flag]: true, published: true, ...(exceptId ? { id: { not: exceptId } } : {}) } });
  return n >= (flag === "highlight" ? MAX_HIGHLIGHTS : MAX_HERO);
}
const LIMIT_MSG = {
  highlight: `ปักเรื่องเด่นได้สูงสุด ${MAX_HIGHLIGHTS} ข่าว — เอาข่าวอื่นออกจากเรื่องเด่นก่อน`,
  heroSlide: `สไลด์หน้าแรกมีได้สูงสุด ${MAX_HERO} ข่าว — เอาข่าวอื่นออกจากสไลด์ก่อน`,
};

export async function saveFaNews(input: NewsInput): Promise<FormResult & { id?: number }> {
  const user = await requireFaUser();
  const title = String(input.title ?? "").trim().slice(0, 500);
  if (!title) return fail("กรอกหัวข้อข่าว");
  const category = NEWS_CATEGORIES.some((c) => c.value === input.category) ? input.category : "fa";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date ?? "")) return fail("เลือกวันที่ข่าว");
  const publishedAt = new Date(`${input.date}T12:00:00+07:00`);
  const coverUrl = safeImage(input.coverUrl);
  const blocks = cleanBlocks(input.blocks);
  const published = !!input.published;
  const highlight = !!input.highlight && published;
  const heroSlide = !!input.heroSlide && published;
  if (heroSlide && !coverUrl) return fail("ข่าวที่ขึ้นสไลด์หน้าแรกต้องมีภาพปก");
  if (highlight && (await overLimit("highlight", input.id))) return fail(LIMIT_MSG.highlight);
  if (heroSlide && (await overLimit("heroSlide", input.id))) return fail(LIMIT_MSG.heroSlide);

  const data = {
    title,
    category,
    publishedAt,
    coverUrl,
    coverW: coverUrl ? Math.round(Number(input.coverW) || 1600) : null,
    coverH: coverUrl ? Math.round(Number(input.coverH) || 900) : null,
    // ภาพย่อในรายการ = ภาพปก (ข่าวเดิมที่ดึงมามีภาพย่อแยก — เปลี่ยนภาพปกแล้วใช้ภาพปกใหม่)
    thumbUrl: coverUrl,
    linkUrl: safeHref(input.linkUrl),
    blocks: blocks as unknown as Prisma.InputJsonValue,
    highlight,
    heroSlide,
    published,
    updatedBy: user.email,
  };

  let id = input.id;
  if (id) {
    const before = await prisma.faNews.findUnique({ where: { id }, select: { coverUrl: true, thumbUrl: true } });
    if (!before) return fail("ไม่พบข่าวนี้");
    // ภาพปกเดิมไม่เปลี่ยน → คงภาพย่อเดิมไว้
    if (before.coverUrl === coverUrl) data.thumbUrl = before.thumbUrl ?? coverUrl;
    await prisma.faNews.update({ where: { id }, data });
    await audit(user.email, "FA_NEWS_UPDATE", { summary: `แก้ไขข่าว: ${title}`, details: { id } });
  } else {
    const row = await prisma.faNews.create({ data: { ...data, slug: await newSlug() } });
    id = row.id;
    await audit(user.email, "FA_NEWS_CREATE", { summary: `เพิ่มข่าว: ${title}`, details: { id } });
  }
  refresh();
  return { ok: true, id };
}

export async function setFaNewsFlag(id: number, flag: "highlight" | "heroSlide" | "published", value: boolean): Promise<FormResult> {
  const user = await requireFaUser();
  const row = await prisma.faNews.findUnique({ where: { id }, select: { title: true, published: true, coverUrl: true } });
  if (!row) return fail("ไม่พบข่าวนี้");
  if (value && flag !== "published") {
    if (!row.published) return fail("ข่าวที่ซ่อนอยู่ปักหมุดไม่ได้ — เผยแพร่ข่าวก่อน");
    if (flag === "heroSlide" && !row.coverUrl) return fail("ข่าวที่ขึ้นสไลด์หน้าแรกต้องมีภาพปก");
    if (await overLimit(flag, id)) return fail(LIMIT_MSG[flag]);
  }
  // ซ่อนข่าว = เอาออกจากเรื่องเด่นและสไลด์ด้วย
  const data = flag === "published" && !value ? { published: false, highlight: false, heroSlide: false } : { [flag]: value };
  await prisma.faNews.update({ where: { id }, data: { ...data, updatedBy: user.email } });
  const label = { highlight: value ? "ปักเรื่องเด่น" : "เอาออกจากเรื่องเด่น", heroSlide: value ? "ขึ้นสไลด์หน้าแรก" : "เอาออกจากสไลด์", published: value ? "เผยแพร่" : "ซ่อน" }[flag];
  await audit(user.email, "FA_NEWS_UPDATE", { summary: `${label}: ${row.title}`, details: { id } });
  refresh();
  return { ok: true };
}

export async function deleteFaNews(id: number): Promise<FormResult> {
  const user = await requireFaUser();
  const row = await prisma.faNews.findUnique({ where: { id }, select: { title: true, slug: true } });
  if (!row) return fail("ไม่พบข่าวนี้");
  await prisma.faNews.delete({ where: { id } });
  await audit(user.email, "FA_NEWS_DELETE", { summary: `ลบข่าว: ${row.title}`, details: { id, slug: row.slug } });
  refresh();
  return { ok: true };
}

// ---------- ผู้ใช้งานหลังบ้าน FA Thailand (เฉพาะผู้ดูแลระบบ) ----------

async function requireFaAdmin() {
  const user = await requireFaUser();
  if (user.role !== "ADMIN") throw new Error("เฉพาะผู้ดูแลระบบเท่านั้นที่ทำรายการนี้ได้");
  return user;
}

export async function createFaStaff(fd: FormData): Promise<FormResult> {
  const admin = await requireFaAdmin();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("อีเมลไม่ถูกต้อง");
  if (password.length < 8) return fail("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
  // อีเมลนี้เป็นบัญชีแอดมิน/เจ้าหน้าที่อยู่แล้ว → ห้ามซ้ำ (ทางเข้าหลังบ้าน FA Thailand หาบัญชี ADMIN และ FA_STAFF ด้วยอีเมลเดียวกัน)
  if (await prisma.systemUser.findFirst({ where: { email, role: { in: ["ADMIN", "FA_STAFF"] } }, select: { id: true } })) return fail("อีเมลนี้มีบัญชีแล้ว");
  await prisma.systemUser.create({ data: { email, role: "FA_STAFF", passwordHash: await hashPassword(password) } });
  await audit(admin.email, "FA_USER", { summary: `เพิ่มเจ้าหน้าที่เว็บ FA Thailand: ${email}` });
  revalidatePath("/fa-admin/users");
  return { ok: true, message: `เพิ่มบัญชี ${email} แล้ว` };
}

async function faStaff(fd: FormData) {
  const id = Number(fd.get("id"));
  return prisma.systemUser.findFirst({ where: { id, role: "FA_STAFF" } });
}

export async function resetFaStaffPassword(fd: FormData): Promise<FormResult> {
  const admin = await requireFaAdmin();
  const u = await faStaff(fd);
  if (!u) return fail("ไม่พบบัญชีนี้");
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return fail("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
  await prisma.$transaction([
    prisma.systemUser.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(password) } }),
    prisma.session.deleteMany({ where: { userId: u.id } }),
  ]);
  await audit(admin.email, "FA_USER", { summary: `ตั้งรหัสผ่านใหม่ให้ ${u.email} (เว็บ FA Thailand)` });
  return { ok: true, message: "ตั้งรหัสผ่านใหม่แล้ว" };
}

export async function toggleFaStaff(fd: FormData): Promise<FormResult> {
  const admin = await requireFaAdmin();
  const u = await faStaff(fd);
  if (!u) return fail("ไม่พบบัญชีนี้");
  await prisma.$transaction([
    prisma.systemUser.update({ where: { id: u.id }, data: { isActive: !u.isActive } }),
    ...(u.isActive ? [prisma.session.deleteMany({ where: { userId: u.id } })] : []),
  ]);
  await audit(admin.email, "FA_USER", { summary: `${u.isActive ? "ระงับ" : "เปิด"}บัญชี ${u.email} (เว็บ FA Thailand)` });
  revalidatePath("/fa-admin/users");
  return { ok: true };
}

export async function deleteFaStaff(fd: FormData): Promise<FormResult> {
  const admin = await requireFaAdmin();
  const u = await faStaff(fd);
  if (!u) return fail("ไม่พบบัญชีนี้");
  await prisma.systemUser.delete({ where: { id: u.id } });
  await audit(admin.email, "FA_USER", { summary: `ลบบัญชี ${u.email} (เว็บ FA Thailand)` });
  revalidatePath("/fa-admin/users");
  return { ok: true };
}

// ---------- บัญชีของฉัน ----------

export async function changeFaPassword(_prev: PasswordState, fd: FormData): Promise<PasswordState> {
  const user = await requireFaUser();
  return changeOwnPassword(user.id, fd);
}

export async function faLogout() {
  await destroySession();
  redirect("/fa-admin/login");
}
