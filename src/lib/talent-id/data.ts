import { can } from "@/lib/auth/permissions";
import { cache } from "react";
import { cookies } from "next/headers";
import QRCode from "qrcode";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { dobPassword, isGender, isNationalId, isPosition, posGroup, posList, POSITION_INFO, POSITION_ORDER, type Gender, type Position } from "./constants";

// ---------- บัญชีนักกีฬา (SystemUser role PLAYER) ----------
// บัญชีนักกีฬาใช้ได้เฉพาะส่วน /talent-id/me — ระบบหลักถือว่า "ยังไม่ได้ล็อกอิน" (lib/auth getCurrentUser ตัดออก)
// cache: layout + หน้าในคำขอเดียวถามฐานข้อมูลครั้งเดียว
export const getPlayerUser = cache(async function getPlayerUser() {
  const user = await getSessionUser();
  if (!user || user.role !== "PLAYER") return null;
  const player = await prisma.talentPlayer.findUnique({ where: { userId: user.id } });
  return { user, player };
});

export async function requirePlayer() {
  const me = await getPlayerUser();
  if (!me) redirect("/talent-id/login");
  return me;
}

// ---------- บัญชีสเกาต์ (SystemUser role SCOUT) ----------
export const getScoutUser = cache(async function getScoutUser() {
  const user = await getSessionUser();
  if (!user || user.role !== "SCOUT") return null;
  const scout = await prisma.talentScout.findUnique({ where: { userId: user.id } });
  return scout ? { user, scout } : null;
});
export async function requireScout() {
  const me = await getScoutUser();
  if (!me) redirect("/talent-id/scout/login");
  return me;
}

// ผู้ที่ประเมินอีเวนต์นี้ได้: แอดมิน/เจ้าหน้าที่ทุกอีเวนต์ · สเกาต์เฉพาะอีเวนต์ที่ได้รับมอบหมาย
export async function evaluatorFor(eventId: number) {
  const user = await getSessionUser();
  if (!user) return null;
  if (can(user, "talent")) return user;
  if (user.role !== "SCOUT") return null;
  const assigned = await prisma.talentEventScout.findFirst({ where: { eventId, scout: { userId: user.id } }, select: { eventId: true } });
  return assigned ? user : null;
}

// ---------- สวิตช์ ชาย/หญิง ของฝั่งเจ้าหน้าที่ (จำไว้ในคุกกี้) ----------
export const GENDER_COOKIE = "tid_gender";
export const adminGender = cache(async function adminGender(): Promise<Gender> {
  const g = (await cookies()).get(GENDER_COOKIE)?.value;
  if (isGender(g)) return g;
  // ยังไม่เคยเลือก → เปิดฐานข้อมูลที่มีนักกีฬามากกว่า (ไม่ต้องเจอหน้าว่างครั้งแรก)
  const [m, f] = await Promise.all((["M", "F"] as const).map((gender) => prisma.talentPlayer.count({ where: { gender } })));
  return f > m ? "F" : "M";
});

// ---------- รหัส ----------
// Player ID ถาวร: TID-00001 ต่อจากเลขล่าสุด
export async function nextPlayerCode() {
  const last = await prisma.talentPlayer.findFirst({ orderBy: { id: "desc" }, select: { code: true } });
  const n = last ? Number(last.code.replace(/\D/g, "")) + 1 : 1;
  return `TID-${String(n).padStart(5, "0")}`;
}
export async function nextEventCode() {
  const last = await prisma.talentEvent.findFirst({ orderBy: { id: "desc" }, select: { code: true } });
  const n = last ? Number(last.code.replace(/\D/g, "")) + 1 : 1;
  return `EV-${String(n).padStart(4, "0")}`;
}

// ---------- แบ่งทีมอัตโนมัติ ----------
// แจกทีละตำแหน่งให้ทีมที่ยังมีตำแหน่งนั้นน้อยที่สุด · จำนวนคนต่อทีมต่างกันไม่เกิน 1
// เบอร์เสื้อ = ตำแหน่งในสนาม ตามใบให้คะแนนสเกาต์: 1 GK · 2 RB · 3 LB · 4–5 CB · 6 CDM · 7 LW · 8 CM · 9 ST · 10 CAM · 11 RW
// ตำแหน่งหลักก่อน → ตำแหน่งรอง → ช่องว่างในแนวเดียวกัน → เบอร์สำรอง · เลข 3 หลัก (bib) = ทีม × 100 + เบอร์ (ทีม C เบอร์ 7 → 307)
export function splitTeams<T extends { id: number; position: string | null; position2?: string | null }>(rows: T[], teamCount: number) {
  const n = Math.max(1, Math.min(9, teamCount));
  const rank = (p: string | null) => {
    const i = POSITION_ORDER.findIndex((k) => k === p || POSITION_INFO[k].group === p);
    return i < 0 ? 99 : i;
  };
  const sorted = [...rows].sort((a, b) => rank(a.position) - rank(b.position) || a.id - b.id);
  const teams: T[][] = Array.from({ length: n }, () => []);
  const base = Math.floor(rows.length / n);
  let extra = rows.length % n; // จำนวนทีมที่มีคนเกินได้ 1 คน
  for (const r of sorted) {
    const open = teams.filter((t) => t.length < base || (t.length === base && extra > 0));
    const load = (t: T[]) => [t.filter((x) => x.position === r.position).length, t.filter((x) => posGroup(x.position) === posGroup(r.position)).length, t.length];
    const to = open.reduce((best, t) => {
      const [a, b] = [load(t), load(best)];
      const d = a.findIndex((v, i) => v !== b[i]);
      return d >= 0 && a[d] < b[d] ? t : best;
    });
    if (to.length === base) extra--;
    to.push(r);
  }
  return teams.flatMap((list, t) => {
    const used = new Set<number>();
    const spot = new Map<number, { shirtNo: number; dayPosition: string | null }>();
    const place = (wants: (r: T) => string[]) => {
      for (const r of list) {
        if (spot.has(r.id)) continue;
        const at = wants(r).find((k) => isPosition(k) && !used.has(POSITION_INFO[k].no)) as Position | undefined;
        if (!at) continue;
        used.add(POSITION_INFO[at].no);
        spot.set(r.id, { shirtNo: POSITION_INFO[at].no, dayPosition: at });
      }
    };
    place((r) => (r.position ? [r.position] : []));
    place((r) => posList(r.position2));
    place((r) => POSITION_ORDER.filter((k) => POSITION_INFO[k].group === posGroup(r.position)));
    for (const r of list) {
      if (spot.has(r.id)) continue;
      let no = r.position === "GK" ? 12 : 2; // เบอร์ 1 เก็บไว้ให้ผู้รักษาประตู
      while (used.has(no)) no++;
      used.add(no);
      spot.set(r.id, { shirtNo: no, dayPosition: r.position });
    }
    return list.map((r) => ({ id: r.id, team: t + 1, bib: (t + 1) * 100 + spot.get(r.id)!.shirtNo, ...spot.get(r.id)! }));
  });
}

// เกรดเฉลี่ยจากสเกาต์หลายคน (A=4 … D=1) → ตัวอักษร
export function averageGrade(grades: (string | null)[]) {
  const map: Record<string, number> = { A: 4, B: 3, C: 2, D: 1 };
  const vals = grades.map((g) => (g ? map[g] : 0)).filter(Boolean);
  if (!vals.length) return null;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return ["D", "C", "B", "A"][Math.max(0, Math.min(3, Math.round(avg) - 1))];
}

// QR ประจำตัวนักกีฬา (svg) — สีดำบนขาว ใช้กับหน้าต่าง QR เด้งขึ้นทุกจุด
export function playerQrSvg(token: string) {
  return qrSvg(token);
}

// QR ทั่วไป (svg ดำบนขาว ขอบแคบ)
export function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#ffffff" } });
}

// ---------- บัญชีเข้าสู่ระบบของนักกีฬา (ชื่อผู้ใช้ = เลขบัตรประชาชน · รหัสผ่านเริ่มต้น = วันเกิด) ----------
// ให้บัญชีตรงกับแฟ้มนักกีฬา: มีเลขบัตร + วันเกิด แต่ยังไม่มีบัญชี → สร้าง · เลขบัตรเปลี่ยน → เปลี่ยนชื่อผู้ใช้ตาม
// resetPassword = ตั้งรหัสผ่านกลับเป็นวันเกิด · คืนข้อความสั้นๆ ให้เจ้าหน้าที่เห็นผล
export async function syncPlayerLogin(playerId: number, { resetPassword = false } = {}): Promise<string> {
  const p = await prisma.talentPlayer.findUnique({ where: { id: playerId }, include: { user: true } });
  if (!p) return "ไม่พบนักกีฬา";
  const nid = p.nationalId && isNationalId(p.nationalId) ? p.nationalId : null;
  if (!p.user) {
    if (!nid) return "ยังไม่มีบัญชี (ต้องมีเลขบัตรประชาชน)";
    if (!p.dob) return "ยังไม่มีบัญชี (ต้องมีวันเกิด ใช้เป็นรหัสผ่าน)";
    if (await prisma.systemUser.findUnique({ where: { email_role: { email: nid, role: "PLAYER" } } })) return "เลขบัตรนี้ถูกใช้กับบัญชีอื่นแล้ว";
    const user = await prisma.systemUser.create({ data: { email: nid, role: "PLAYER", passwordHash: await hashPassword(dobPassword(p.dob)) } });
    await prisma.talentPlayer.update({ where: { id: p.id }, data: { userId: user.id } });
    return "สร้างบัญชีแล้ว: เข้าสู่ระบบด้วยเลขบัตรประชาชน รหัสผ่านคือวันเกิด";
  }
  const data: { email?: string; passwordHash?: string } = {};
  // บัญชีที่ใช้เลขบัตรเป็นชื่อผู้ใช้ → เปลี่ยนตามเลขบัตรใหม่ (บัญชีเดิมที่สมัครด้วยอีเมลไม่เปลี่ยน)
  if (nid && /^\d{13}$/.test(p.user.email) && p.user.email !== nid) {
    if (await prisma.systemUser.findUnique({ where: { email_role: { email: nid, role: "PLAYER" } } })) return "เลขบัตรนี้ถูกใช้กับบัญชีอื่นแล้ว";
    data.email = nid;
  }
  if (resetPassword) {
    if (!p.dob) return "ตั้งรหัสผ่านไม่ได้ — ยังไม่มีวันเกิด";
    data.passwordHash = await hashPassword(dobPassword(p.dob));
  }
  if (Object.keys(data).length) await prisma.systemUser.update({ where: { id: p.user.id }, data });
  return resetPassword ? "ตั้งรหัสผ่านเป็นวันเกิดแล้ว" : "บันทึกแล้ว";
}

// วันเกิดเปลี่ยน: ถ้ารหัสผ่านยังเป็นวันเกิดเดิม → เปลี่ยนเป็นวันเกิดใหม่ (นักกีฬาจะได้ไม่งงว่ารหัสคืออะไร)
export async function followDobPassword(userId: number | null, oldDob: Date | null, newDob: Date | null) {
  if (!userId || !oldDob || !newDob || dobPassword(oldDob) === dobPassword(newDob)) return;
  const user = await prisma.systemUser.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (user && (await verifyPassword(dobPassword(oldDob), user.passwordHash)))
    await prisma.systemUser.update({ where: { id: userId }, data: { passwordHash: await hashPassword(dobPassword(newDob)) } });
}
