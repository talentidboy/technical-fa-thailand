"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { AREAS, HAS_LEVELS, STAFF_ROLES, accessOf, isStaffAccount } from "@/lib/auth/permissions";
import type { FormResult } from "@/components/ui/ResultForm";

// บัญชีเจ้าหน้าที่ทุกแบบ (ADMIN / STAFF / FA_STAFF) — เฉพาะผู้ดูแลระบบ
// บัญชีผู้ฝึกสอน อคาเดมี วิทยากร สเกาต์ นักกีฬา จัดการในส่วนของตัวเอง แก้จากที่นี่ไม่ได้
type Admin = Awaited<ReturnType<typeof requireAdmin>>;

async function attempt(fn: (admin: Admin) => Promise<string | void>): Promise<FormResult> {
  try {
    const message = await fn(await requireAdmin());
    revalidatePath("/users", "layout");
    return { ok: true, ...(message ? { message } : {}) };
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, error: err instanceof Error ? err.message : "บันทึกไม่สำเร็จ" };
  }
}

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

function readPassword(fd: FormData) {
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) throw new Error("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");
  return hashPassword(password);
}

async function readAccount(fd: FormData, id?: number) {
  const email = text(fd, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("อีเมลไม่ถูกต้อง");
  const role = text(fd, "role");
  if (!isStaffAccount(role)) throw new Error("กรุณาเลือกประเภทบัญชี");
  const permissions =
    role === "STAFF"
      ? AREAS.flatMap(({ key }) => {
          const v = text(fd, `area_${key}`);
          if (v !== "view" && v !== "manage") return [];
          return [HAS_LEVELS.includes(key) && v === "manage" ? `${key}:manage` : key];
        })
      : null;
  if (permissions && !permissions.length) throw new Error("เลือกส่วนที่เข้าได้อย่างน้อย 1 ส่วน");
  // บัญชีที่ใช้หน้าเข้าสู่ระบบเดียวกันห้ามมีอีเมลซ้ำ: ลิงก์เจ้าหน้าที่ = ADMIN/STAFF · เว็บ FA Thailand = ADMIN/FA_STAFF/STAFF ที่ได้สิทธิ์ส่วนนั้น
  const same = await prisma.systemUser.findMany({ where: { email, role: { in: Object.keys(STAFF_ROLES) }, ...(id ? { id: { not: id } } : {}) }, select: { role: true, permissions: true } });
  const doors = (u: { role: string; permissions: string | null }) => [...(u.role !== "FA_STAFF" ? ["staff"] : []), ...(accessOf(u, "fa-site") !== "none" ? ["fa"] : [])];
  const mine = doors({ role, permissions: permissions?.join(",") ?? null });
  if (same.some((u) => u.role === role || doors(u).some((d) => mine.includes(d)))) throw new Error("อีเมลนี้มีบัญชีเจ้าหน้าที่อยู่แล้ว");
  return { email, role, name: text(fd, "name").slice(0, 120) || null, permissions: permissions?.join(",") ?? null };
}

async function target(fd: FormData, admin: Admin, { self = false } = {}) {
  const id = Number(fd.get("id"));
  const user = Number.isInteger(id) ? await prisma.systemUser.findFirst({ where: { id, role: { in: Object.keys(STAFF_ROLES) } } }) : null;
  if (!user) throw new Error("ไม่พบบัญชีนี้");
  // กันล็อกตัวเองออก — จึงมีผู้ดูแลระบบเหลืออย่างน้อย 1 คนเสมอ
  if (!self && user.id === admin.id) throw new Error("ทำรายการนี้กับบัญชีของตัวเองไม่ได้");
  return user;
}

const access = (u: { role: string; permissions: string | null }) => {
  const list = AREAS.filter((a) => accessOf(u, a.key) !== "none").map((a) => `${a.label}${HAS_LEVELS.includes(a.key) ? (accessOf(u, a.key) === "manage" ? " (จัดการ)" : " (ดูข้อมูล)") : ""}`);
  return u.role === "ADMIN" ? "ทุกส่วน" : list.join(", ") || "ไม่มี";
};

export async function createUser(fd: FormData): Promise<FormResult> {
  const res = await attempt(async (admin) => {
    const data = await readAccount(fd);
    await prisma.systemUser.create({ data: { ...data, passwordHash: await readPassword(fd) } });
    await audit(admin.email, "STAFF_USER", { summary: `เพิ่มบัญชี ${data.email} · เข้าได้: ${access(data)}` });
  });
  if (res.ok) redirect("/users");
  return res;
}

export async function updateUser(fd: FormData): Promise<FormResult> {
  return attempt(async (admin) => {
    const before = await target(fd, admin, { self: true });
    const data = await readAccount(fd, before.id);
    if (before.id === admin.id && data.role !== "ADMIN") throw new Error("ลดสิทธิ์บัญชีของตัวเองไม่ได้ ให้ผู้ดูแลระบบคนอื่นทำให้");
    await prisma.systemUser.update({ where: { id: before.id }, data });
    await audit(admin.email, "STAFF_USER", {
      summary: `แก้ไขบัญชี ${data.email} · เข้าได้: ${access(data)}`,
      details: { before: { email: before.email, name: before.name, role: before.role, access: access(before) }, after: { email: data.email, name: data.name, role: data.role, access: access(data) } },
    });
    return "บันทึกแล้ว มีผลทันที";
  });
}

export async function resetUserPassword(fd: FormData): Promise<FormResult> {
  return attempt(async (admin) => {
    const user = await target(fd, admin);
    await prisma.$transaction([
      prisma.systemUser.update({ where: { id: user.id }, data: { passwordHash: await readPassword(fd) } }),
      prisma.session.deleteMany({ where: { userId: user.id } }),
    ]);
    await audit(admin.email, "STAFF_USER", { summary: `ตั้งรหัสผ่านใหม่ให้ ${user.email}` });
    return "ตั้งรหัสผ่านใหม่แล้ว";
  });
}

export async function toggleUser(fd: FormData): Promise<FormResult> {
  return attempt(async (admin) => {
    const user = await target(fd, admin);
    await prisma.$transaction([
      prisma.systemUser.update({ where: { id: user.id }, data: { isActive: !user.isActive } }),
      ...(user.isActive ? [prisma.session.deleteMany({ where: { userId: user.id } })] : []),
    ]);
    await audit(admin.email, "STAFF_USER", { summary: `${user.isActive ? "ระงับ" : "เปิดใช้"}บัญชี ${user.email}` });
  });
}

export async function deleteUser(fd: FormData): Promise<FormResult> {
  const res = await attempt(async (admin) => {
    const user = await target(fd, admin);
    // ผลประเมิน Talent ID ผูกกับบัญชีผู้ประเมินและจะถูกลบตามไปด้วย
    const evaluations = await prisma.talentEvaluation.count({ where: { scoutId: user.id } });
    if (evaluations) throw new Error(`บัญชีนี้มีผลประเมิน Talent ID ${evaluations} รายการซึ่งจะหายไปด้วย ให้ใช้ “ระงับบัญชี” แทน`);
    await prisma.systemUser.delete({ where: { id: user.id } });
    await audit(admin.email, "STAFF_USER", { summary: `ลบบัญชี ${user.email}` });
  });
  if (res.ok) redirect("/users");
  return res;
}
