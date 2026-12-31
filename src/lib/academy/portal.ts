import { redirect } from "next/navigation";
import { after } from "next/server";
import { prisma } from "../prisma";
import { PRODUCTION_URL } from "@/lib/seo";
import { getAcademyUser } from "../auth";
import { isEmailConfigured, sendEmail } from "../email";

// พอร์ทัลอคาเดมี: ต้องล็อกอินด้วยบัญชีอคาเดมี · approved = ต้องได้รับอนุมัติให้ดูแลอคาเดมีแล้ว (ไม่งั้นกลับหน้าภาพรวม)
export async function requireAcademy({ approved = true } = {}) {
  const au = await getAcademyUser();
  if (!au) redirect("/academies/login");
  if (approved && au.member.status !== "APPROVED") redirect("/academies/portal");
  return au;
}

export const APPLICATION_KINDS: Record<string, string> = { NEW: "ขอใบอนุญาตใหม่", RENEWAL: "ต่ออายุ", UPGRADE: "เลื่อนระดับ" };
export const APPLICATION_STATUS: Record<string, { label: string; tone: string }> = {
  DRAFT: { label: "กำลังกรอก", tone: "bg-slate-100 text-slate-600 ring-slate-200" },
  SUBMITTED: { label: "รอตรวจ", tone: "bg-sky-50 text-sky-700 ring-sky-200" },
  NEEDS_FIX: { label: "ต้องแก้ไข", tone: "bg-amber-50 text-amber-700 ring-amber-200" },
  APPROVED: { label: "อนุมัติแล้ว", tone: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  REJECTED: { label: "ไม่อนุมัติ", tone: "bg-red-50 text-red-700 ring-red-200" },
};
export const EVIDENCE_STATUS: Record<string, { label: string; tone: string }> = {
  PENDING: { label: "รอตรวจ", tone: "bg-slate-100 text-slate-600" },
  PASS: { label: "ผ่าน", tone: "bg-emerald-100 text-emerald-800" },
  FIX: { label: "ต้องแก้ไข", tone: "bg-amber-100 text-amber-900" },
  FAIL: { label: "ไม่ผ่าน", tone: "bg-red-100 text-red-800" },
};
export const MEMBER_STATUS: Record<string, { label: string; tone: string }> = {
  PENDING: { label: "รออนุมัติ", tone: "bg-amber-50 text-amber-700" },
  APPROVED: { label: "อนุมัติแล้ว", tone: "bg-emerald-50 text-emerald-700" },
  REJECTED: { label: "ไม่อนุมัติ", tone: "bg-red-50 text-red-700" },
};
export const OPEN_STATUSES =["DRAFT", "SUBMITTED", "NEEDS_FIX"];
// กรอกหลายระดับพร้อมกันได้ (ระดับละ 1 ใบ) — ใบที่ควรเปิดก่อน: ต้องแก้ไข → รอตรวจ → ฉบับร่างล่าสุด
export function mainOpenApplication<T extends { status: string }>(newestFirst: T[]): T | undefined {
  return ["NEEDS_FIX", "SUBMITTED", "DRAFT"].map((s) => newestFirst.find((a) => a.status === s)).find(Boolean);
}
export const EDITABLE_STATUSES = ["DRAFT", "NEEDS_FIX"];

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || PRODUCTION_URL;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// ผู้รับอีเมลผลการพิจารณา: บัญชีผู้ดูแล + อีเมลอคาเดมี + ผู้ประสานงานในรายชื่อบุคลากร (ไม่ส่งซ้ำ)
export async function decisionRecipients(academyId: number) {
  const a = await prisma.academy.findUnique({
    where: { id: academyId },
    select: {
      email: true,
      members: { where: { status: "APPROVED" }, select: { user: { select: { email: true } } } },
      staff: { where: { role: "COORDINATOR" }, select: { email: true } },
    },
  });
  const all = [...(a?.members.map((m) => m.user.email) ?? []), a?.email, ...(a?.staff.map((s) => s.email) ?? [])];
  return [...new Set(all.map((e) => e?.trim().toLowerCase() ?? "").filter((e) => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(e)))];
}

// แจ้งเตือนในพอร์ทัล + อีเมลถึงผู้ดูแลอคาเดมี · decision = ผลการพิจารณา ส่งถึงอีเมลอคาเดมีและผู้ประสานงานด้วย (อีเมลส่งหลังตอบกลับแล้ว ไม่ทำให้หน้าช้า)
export async function notifyAcademy(academyId: number, notice: { title: string; body?: string; link?: string }, { decision = false } = {}) {
  await prisma.academyNotice.create({ data: { academyId, ...notice } });
  if (!isEmailConfigured()) return;
  const members = await prisma.academyMember.findMany({ where: { academyId, status: "APPROVED" }, include: { user: { select: { email: true } } } });
  const to = members.map((m) => ({ email: m.user.email, name: `คุณ${m.name}` }));
  if (decision) {
    const known = new Set(to.map((t) => t.email.toLowerCase()));
    for (const email of await decisionRecipients(academyId)) if (!known.has(email)) to.push({ email, name: "ผู้ประสานงานอคาเดมี" });
  }
  after(async () => {
    for (const m of to) {
      await sendEmail({
        to: m.email,
        subject: `[FA Thailand Academy Licensing] ${notice.title}`,
        html: `<p>เรียน ${esc(m.name)}</p><p><b>${esc(notice.title)}</b></p>${notice.body ? `<p>${esc(notice.body).replace(/\n/g, "<br>")}</p>` : ""}<p><a href="${SITE()}${notice.link ?? "/academies/portal"}">เปิดพอร์ทัลอคาเดมี</a></p><p style="color:#64748b;font-size:12px">FA Thailand — อีเมลนี้ส่งอัตโนมัติ</p>`,
      }).catch((err) => console.error("[academy] ส่งอีเมลไม่สำเร็จ", err));
    }
  });
}
