import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { ON_LIST, type Gender } from "./constants";
import { isIdpStatus, playerProgress, type IdpData, type IdpStatus } from "./idp";

// ข้อมูล IDP สำหรับหน้ารวมของเจ้าหน้าที่ · เอกสารพิมพ์ · Excel (ใช้ตัวกรองชุดเดียวกัน)
export type IdpFilter = { gender: Gender; season: number; event?: number | null; status?: string | null; q?: string | null; codes?: string[] };

const PLAYER_SELECT = {
  id: true,
  code: true,
  gender: true,
  firstName: true,
  lastName: true,
  nickname: true,
  dob: true,
  birthYear: true,
  position: true,
  foot: true,
  heightCm: true,
  weightKg: true,
  club: true,
  school: true,
  photoUrl: true,
} satisfies Prisma.TalentPlayerSelect;
export type IdpPlayer = Prisma.TalentPlayerGetPayload<{ select: typeof PLAYER_SELECT }>;

export type IdpRow = {
  player: IdpPlayer;
  idp: { id: number; status: IdpStatus; data: IdpData; submittedAt: Date | null; reviewedAt: Date | null; reviewedBy: string | null; updatedAt: Date } | null;
  progress: { done: number; total: number };
};

// อ่านค่าตัวกรองจากลิงก์ (?season=&event=&status=&q=&p=TID-00001&p=...)
export function readIdpFilter(sp: Record<string, string | string[] | undefined>, gender: Gender, fallbackSeason: number): IdpFilter {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]) ?? "";
  const season = Number(one("season"));
  const event = Number(one("event"));
  const codes = ([] as string[]).concat(sp.p ?? []).map((c) => c.trim().toUpperCase()).filter((c) => /^TID-\d+$/.test(c));
  return {
    gender,
    season: Number.isInteger(season) && season > 2000 && season < 2100 ? season : fallbackSeason,
    event: Number.isInteger(event) && event > 0 ? event : null,
    status: one("status") || null,
    q: one("q").trim() || null,
    codes,
  };
}

export const filterQuery = (f: IdpFilter, extra: Record<string, string> = {}) => {
  const qs = new URLSearchParams();
  qs.set("season", String(f.season));
  if (f.event) qs.set("event", String(f.event));
  if (f.status) qs.set("status", f.status);
  if (f.q) qs.set("q", f.q);
  for (const c of f.codes ?? []) qs.append("p", c);
  for (const [k, v] of Object.entries(extra)) qs.set(k, v);
  return qs.toString();
};

// แถวของหน้ารวม: เลือกอีเวนต์ → นักกีฬาทุกคนในอีเวนต์ (รวมคนที่ยังไม่เริ่มกรอก) · ไม่เลือก → เฉพาะคนที่มี IDP ของปีนั้น
// status "NONE" = ยังไม่เริ่ม (เฉพาะเมื่อเลือกอีเวนต์หรือเลือกรายคน)
export async function loadIdpRows(f: IdpFilter, limit = 2000): Promise<IdpRow[]> {
  const q = f.q?.trim();
  const search: Prisma.TalentPlayerWhereInput | undefined = q
    ? {
        OR: [
          { code: { contains: q, mode: "insensitive" } },
          { firstName: { contains: q, mode: "insensitive" } },
          { lastName: { contains: q, mode: "insensitive" } },
          { nickname: { contains: q, mode: "insensitive" } },
          ...(q.includes(" ") ? [{ AND: [{ firstName: { contains: q.split(/\s+/)[0], mode: "insensitive" as const } }, { lastName: { contains: q.split(/\s+/).slice(1).join(" "), mode: "insensitive" as const } }] }] : []),
        ],
      }
    : undefined;
  const listAll = Boolean(f.event || f.codes?.length);
  const status = (f.status === "NONE" && listAll) || isIdpStatus(f.status) ? f.status : null;
  const where: Prisma.TalentPlayerWhereInput = {
    gender: f.gender,
    ...(f.codes?.length ? { code: { in: f.codes } } : {}),
    ...(f.event ? { entries: { some: { eventId: f.event, status: { in: ON_LIST } } } } : {}),
    ...(status === "NONE" ? { idps: { none: { season: f.season } } } : status ? { idps: { some: { season: f.season, status } } } : listAll ? {} : { idps: { some: { season: f.season } } }),
    ...(search ?? {}),
  };
  const players = await prisma.talentPlayer.findMany({
    where,
    select: { ...PLAYER_SELECT, idps: { where: { season: f.season }, select: { id: true, status: true, data: true, submittedAt: true, reviewedAt: true, reviewedBy: true, updatedAt: true } } },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    take: limit,
  });
  // รายคนที่เลือกมา → เรียงตามลำดับที่เลือก
  if (f.codes?.length) players.sort((a, b) => f.codes!.indexOf(a.code) - f.codes!.indexOf(b.code));
  return players.map(({ idps, ...player }) => {
    const i = idps[0];
    const idp = i ? { ...i, status: (isIdpStatus(i.status) ? i.status : "DRAFT") as IdpStatus, data: (i.data ?? {}) as IdpData } : null;
    return { player, idp, progress: playerProgress(idp?.data) };
  });
}

// ปีที่มี IDP อยู่ (ให้เลือกในหน้ารวม) + ปีปัจจุบันเสมอ
export async function idpSeasons(current: number) {
  const rows = await prisma.talentIdp.findMany({ distinct: ["season"], select: { season: true }, orderBy: { season: "desc" } });
  return [...new Set([current, ...rows.map((r) => r.season)])].sort((a, b) => b - a);
}

export function ageOn(dob: Date | null, at = new Date()) {
  if (!dob) return null;
  let age = at.getFullYear() - dob.getFullYear();
  if (at.getMonth() < dob.getMonth() || (at.getMonth() === dob.getMonth() && at.getDate() < dob.getDate())) age--;
  return age;
}
