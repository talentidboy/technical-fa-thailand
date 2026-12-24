import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { ON_LIST, type Gender } from "./constants";

// นักกีฬาสำหรับหน้ารวมผลทดสอบของเจ้าหน้าที่ · ไม่เลือกอีเวนต์และไม่ค้นหา = เฉพาะคนที่มีผลแล้ว · เลือก/ค้นหา = ทุกคนที่ตรง (รวมคนที่ยังไม่มีผล)
export type TestFilter = { event: number | null; q: string };
export function readTestFilter(sp: Record<string, string | string[] | undefined>): TestFilter {
  const one = (k: string) => String((Array.isArray(sp[k]) ? sp[k][0] : sp[k]) ?? "").trim();
  const event = Number(one("event"));
  return { event: Number.isInteger(event) && event > 0 && event < 2 ** 31 ? event : null, q: one("q").slice(0, 80) };
}

export function loadTestPlayers(kind: "physical" | "mental", gender: Gender, f: TestFilter) {
  const words = f.q.split(/\s+/).filter(Boolean);
  const has = (k: "code" | "firstName" | "lastName" | "nickname", w: string): Prisma.TalentPlayerWhereInput => ({ [k]: { contains: w, mode: "insensitive" } });
  return prisma.talentPlayer.findMany({
    where: {
      gender,
      ...(f.event ? { entries: { some: { eventId: f.event, status: { in: ON_LIST } } } } : {}),
      AND: words.map((w) => ({ OR: [has("code", w), has("firstName", w), has("lastName", w), has("nickname", w)] })),
      ...(f.event || words.length ? {} : kind === "physical" ? { physicalTests: { some: {} } } : { mentalTests: { some: {} } }),
    },
    select: {
      id: true,
      code: true,
      firstName: true,
      lastName: true,
      position: true,
      photoUrl: true,
      physicalTests: { orderBy: { createdAt: "desc" }, take: kind === "physical" ? undefined : 0 },
      mentalTests: { orderBy: { createdAt: "desc" }, take: kind === "mental" ? 1 : 0 },
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    take: 2000,
  });
}

export const testEvents = (gender: Gender) => prisma.talentEvent.findMany({ where: { gender }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, ageGroup: true } });
