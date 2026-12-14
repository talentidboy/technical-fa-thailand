import { cache } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ON_LIST, type EventStatus } from "./constants";

// กล่องอีเวนต์ของฝั่งเจ้าหน้าที่: ตัวเลขของแต่ละอีเวนต์ + "ขั้นต่อไป" ที่ควรทำ (ใช้ทั้งกล่องในหน้ารวมและหน้าในกล่อง)

export const eventPath = (id: number, tool = "") => `/talent-id/manage/events/${id}${tool ? `/${tool}` : ""}`;

// อีเวนต์ของหน้าในกล่อง (layout + page เรียกซ้ำได้ ดึงจากฐานข้อมูลครั้งเดียวต่อคำขอ)
export const hubEvent = cache(async (raw: string) => {
  const id = Number(raw);
  const ev = Number.isInteger(id) && id > 0 ? await prisma.talentEvent.findUnique({ where: { id } }) : null;
  if (!ev) notFound();
  return ev;
});

export type EventCounts = {
  total: number;
  applied: number; // สมัครแล้ว รอตรวจ
  selected: number; // ได้สิทธิ์ รอตอบรับ
  confirmed: number;
  declined: number;
  rejected: number;
  invited: number; // มีสิทธิ์ (ได้สิทธิ์ + ยืนยัน)
  onList: number; // อยู่ในรายชื่อ (จัดทีม/ลงทะเบียน/ประเมินได้)
  arrived: number;
  unassigned: number; // อยู่ในรายชื่อแต่ยังไม่มีทีมหรือเบอร์เสื้อ
  evaluated: number;
};
const ZERO: EventCounts = { total: 0, applied: 0, selected: 0, confirmed: 0, declined: 0, rejected: 0, invited: 0, onList: 0, arrived: 0, unassigned: 0, evaluated: 0 };

// ตัวเลขของหลายอีเวนต์พร้อมกัน (4 คำสั่ง ไม่ว่ากี่อีเวนต์)
export async function eventCounts(ids: number[]): Promise<Map<number, EventCounts>> {
  const out = new Map(ids.map((id) => [id, { ...ZERO }]));
  if (!ids.length) return out;
  const where = { eventId: { in: ids } };
  const [byStatus, arrived, unassigned, evaluated] = await Promise.all([
    prisma.talentEntry.groupBy({ by: ["eventId", "status"], where, _count: true }),
    prisma.talentEntry.groupBy({ by: ["eventId"], where: { ...where, checkedInAt: { not: null } }, _count: true }),
    prisma.talentEntry.groupBy({ by: ["eventId"], where: { ...where, status: { in: ON_LIST }, OR: [{ team: null }, { shirtNo: null }] }, _count: true }),
    prisma.talentEntry.groupBy({ by: ["eventId"], where: { ...where, evaluations: { some: {} } }, _count: true }),
  ]);
  const KEY: Record<string, keyof EventCounts> = { APPLIED: "applied", SELECTED: "selected", CONFIRMED: "confirmed", DECLINED: "declined", REJECTED: "rejected" };
  for (const g of byStatus) {
    const c = out.get(g.eventId)!;
    c.total += g._count;
    if (KEY[g.status]) c[KEY[g.status]] += g._count;
  }
  for (const c of out.values()) {
    c.invited = c.selected + c.confirmed;
    c.onList = c.applied + c.invited;
  }
  for (const g of arrived) out.get(g.eventId)!.arrived = g._count;
  for (const g of unassigned) out.get(g.eventId)!.unassigned = g._count;
  for (const g of evaluated) out.get(g.eventId)!.evaluated = g._count;
  return out;
}

export const hubCounts = cache(async (id: number) => (await eventCounts([id])).get(id)!);

// ขั้นต่อไปตามสถานะและตัวเลข: ไปเครื่องมือไหน (tool) หรือเปลี่ยนสถานะได้ในปุ่มเดียว (status) หรือเปิดหน้าสาธารณะ (open)
export type NextStep = { text: string; cta: string; tool?: string; status?: EventStatus; open?: "public" };
type StepEvent = { status: string; regMode: string; regCloseAt?: Date | null; capacity?: number | null };

export function nextStep(ev: StepEvent, c: EventCounts): NextStep {
  const invite = ev.regMode === "INVITE";
  if (ev.status === "OPEN" && !invite) {
    if (ev.regCloseAt && ev.regCloseAt.getTime() < Date.now()) return { text: "เลยวันปิดรับสมัครแล้ว · ปิดรับเพื่อตรวจรายชื่อ", cta: "ปิดรับสมัคร", status: "CLOSED" };
    if (ev.capacity && c.onList >= ev.capacity && !c.applied) return { text: `รับครบ ${ev.capacity} คนแล้ว · ปิดรับสมัครได้`, cta: "ปิดรับสมัคร", status: "CLOSED" };
  }
  switch (ev.status) {
    case "DRAFT":
      if (!invite) return { text: "ตรวจรายละเอียดให้ครบ แล้วเปิดรับสมัคร", cta: "เปิดรับสมัคร", status: "OPEN" };
      if (!c.invited) return { text: "เรียกตัวนักกีฬาจากฐานข้อมูล", cta: "เรียกตัว", tool: "invites" };
      return { text: `เรียกตัวแล้ว ${c.invited} คน · เปิดให้นักกีฬาเห็นคำเชิญ`, cta: "เปิดให้นักกีฬาเห็น", status: "OPEN" };
    case "OPEN":
      if (invite) return c.selected ? { text: `รอนักกีฬาตอบรับ ${c.selected} คน`, cta: "ดูคำเชิญ", tool: "invites" } : { text: "ตอบรับครบแล้ว · จัดทีมได้เลย", cta: "จัดทีม", tool: "teams" };
      return c.applied ? { text: `มีผู้สมัครรอตรวจ ${c.applied} คน`, cta: "ตรวจผู้สมัคร", tool: "applicants" } : { text: "ยังไม่มีผู้สมัคร · ส่งลิงก์หน้าสมัครให้นักกีฬา", cta: "เปิดหน้าสมัคร", open: "public" };
    case "CLOSED":
      return c.applied
        ? { text: `ยังไม่ได้ตรวจ ${c.applied} คน · ให้สิทธิ์หรือคัดออก`, cta: "ตรวจผู้สมัคร", tool: "applicants" }
        : { text: "ตรวจรายชื่อครบแล้ว · ประกาศผู้มีสิทธิ์", cta: "ประกาศผู้มีสิทธิ์", status: "ANNOUNCED" };
    case "ANNOUNCED":
      if (c.unassigned) return { text: `ยังไม่ได้จัดทีม/เบอร์เสื้อ ${c.unassigned} คน`, cta: "จัดทีม", tool: "teams" };
      if (c.arrived < c.onList) return { text: `วันงาน: สแกนลงทะเบียน (มาแล้ว ${c.arrived}/${c.onList})`, cta: "เปิดหน้าสแกน", tool: "checkin" };
      return { text: "ลงทะเบียนครบแล้ว · ประเมินนักกีฬา", cta: "ประเมิน", tool: "scout" };
    default:
      return { text: c.evaluated ? `คัดเลือกเสร็จ · ประเมินแล้ว ${c.evaluated} คน` : "คัดเลือกเสร็จแล้ว", cta: "ดูผลประเมิน", tool: "scout" };
  }
}

// วันที่ตามเวลาไทย → จำนวนวันจากวันนี้ (0 = วันนี้, ติดลบ = ผ่านไปแล้ว)
const bkkDay = (d: Date) => Date.parse(d.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }));
export const daysFromToday = (d: Date) => Math.round((bkkDay(d) - bkkDay(new Date())) / 86_400_000);

// ข้อความกำหนดเวลาสั้น ๆ (หัวอีเวนต์ / กล่อง): ปิดรับสมัคร · วันงาน · จำนวนที่รับ — urgent = ควรสนใจ (สีทอง)
export function timing(ev: { status: string; regMode: string; eventDate: Date | null; regCloseAt: Date | null; capacity: number | null }, c?: EventCounts) {
  const out: { text: string; urgent?: boolean }[] = [];
  if (ev.status === "OPEN" && ev.regMode === "APPLY" && ev.regCloseAt) {
    const n = daysFromToday(ev.regCloseAt);
    out.push(n < 0 ? { text: "เลยวันปิดรับสมัครแล้ว", urgent: true } : n === 0 ? { text: "ปิดรับสมัครวันนี้", urgent: true } : { text: `ปิดรับสมัครอีก ${n} วัน`, urgent: n <= 3 });
  }
  if (ev.eventDate && ev.status !== "DONE") {
    const n = daysFromToday(ev.eventDate);
    out.push(n === 0 ? { text: "วันนี้วันงาน", urgent: true } : n > 0 ? { text: `วันงานอีก ${n} วัน`, urgent: n <= 3 } : { text: "ผ่านวันงานแล้ว" });
  }
  if (ev.capacity && c) out.push(c.onList > ev.capacity ? { text: `รับ ${ev.capacity} คน · มีชื่อ ${c.onList} (เกิน)`, urgent: true } : { text: `รับ ${ev.capacity} คน · มีชื่อ ${c.onList}` });
  return out;
}
