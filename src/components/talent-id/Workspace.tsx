import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { eventPath } from "@/lib/talent-id/event-hub";

// ลิงก์เดิมของหน้าทำงาน (/talent-id/manage/applicants?event=12 ฯลฯ) → เครื่องมือเดียวกันในกล่องอีเวนต์ (/talent-id/manage/events/12/applicants)
// ไม่ระบุ ?event= → อีเวนต์ที่ยังไม่จบที่ใกล้ที่สุดของฐานข้อมูลที่เลือก (ชาย/หญิง) · ไม่มีอีเวนต์เลย → หน้ารวมอีเวนต์
async function workspaceEvent(raw?: string) {
  const want = Number(raw);
  if (Number.isInteger(want) && want > 0) {
    const ev = await prisma.talentEvent.findUnique({ where: { id: want }, select: { id: true } });
    if (ev) return ev.id;
  }
  const gender = await adminGender();
  const live = await prisma.talentEvent.findFirst({ where: { gender, status: { not: "DONE" } }, orderBy: [{ eventDate: { sort: "asc", nulls: "last" } }, { id: "desc" }], select: { id: true } });
  const any = live ?? (await prisma.talentEvent.findFirst({ where: { gender }, orderBy: [{ eventDate: "desc" }, { id: "desc" }], select: { id: true } }));
  return any?.id;
}

export async function toEventTool(tool: string, sp: Record<string, string | string[] | undefined>): Promise<never> {
  const id = await workspaceEvent(typeof sp.event === "string" ? sp.event : undefined);
  if (!id) redirect("/talent-id/manage/events");
  const rest = new URLSearchParams(Object.entries(sp).filter((kv): kv is [string, string] => kv[0] !== "event" && typeof kv[1] === "string" && kv[1] !== "")).toString();
  redirect(`${eventPath(id, tool)}${rest ? `?${rest}` : ""}`);
}
