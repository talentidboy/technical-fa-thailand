"use server";

import { can } from "@/lib/auth/permissions";
import { prisma } from "@/lib/prisma";
import { parseMinute } from "@/lib/g15/clock";
import { shootoutState } from "@/lib/g15/penalties";
import { normalizeVideoUrl } from "@/lib/g15/video";
import { ALL_AWARDS, BEST_XI_SLOTS, BEST_XI_STAGE } from "@/lib/g15/awards";
import { requireUser } from "@/lib/auth";
import { saveUploadedPhoto } from "@/lib/upload";
import { parseBangkokDateTimeLocal, getNationalBracket } from "@/lib/g15";
import {
  NATIONAL_GROUPS,
  NATIONAL_SEEDS,
  NATIONAL_ROUNDS,
  TEAM_OF_ROUND_SLOTS,
  isKnockoutRound,
  type G15Stage,
} from "@/lib/g15/stage";
import { revalidatePath, updateTag } from "next/cache";

async function requireAdminOrStaff() {
  const user = await requireUser();
  if (!can(user, "g15")) {
    throw new Error("เฉพาะผู้ดูแลระบบและเจ้าหน้าที่เท่านั้นที่ทำรายการนี้ได้");
  }
  return user;
}

function revalidateG15(teamId?: number, matchId?: number) {
  // หน้าสาธารณะอ่านผ่านตัวเก็บผลซ้ำ (g15Db) — ล้างทิ้งทันทีให้คนดูเห็นผลใหม่
  updateTag("g15");
  revalidatePath("/g15-womens-series");
  revalidatePath("/g15-womens-series/matches");
  revalidatePath("/g15-womens-series/standings");
  revalidatePath("/g15-womens-series/stats");
  revalidatePath("/g15-womens-series/teams");
  revalidatePath("/g15-womens-series/stadium");
  revalidatePath("/g15-womens-series/manage");
  if (teamId) {
    revalidatePath(`/g15-womens-series/teams/${teamId}`);
    revalidatePath(`/g15-womens-series/manage/teams/${teamId}`);
  }
  if (matchId) {
    revalidatePath(`/g15-womens-series/matches/${matchId}`);
    revalidatePath(`/g15-womens-series/manage/matches/${matchId}`);
  }
}

// ผลลัพธ์ของ action ที่ฟอร์มฝั่ง client แสดงข้อความเองได้ (ActionForm) — ใช้แทนการ throw สำหรับข้อผิดพลาดจากการกรอก
// เพราะตอน production ข้อความใน Error ที่ throw จาก Server Action จะถูกซ่อน ผู้ใช้จะไม่รู้ว่าผิดตรงไหน
export type ActionResult = { ok: true } | { ok: false; error: string };

async function attempt(fn: () => Promise<void>): Promise<ActionResult> {
  try {
    await fn();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "บันทึกไม่สำเร็จ" };
  }
}

function str(formData: FormData, key: string) {
  const v = String(formData.get(key) ?? "").trim();
  return v || null;
}

// ช่องนาทีของเหตุการณ์ — รับ "23", "45+2", "90+3" หรือ "93" (เกิน 90 แปลงเป็น 90+3)
function minuteFields(formData: FormData, key = "minute") {
  return parseMinute(String(formData.get(key) ?? ""));
}

function int(formData: FormData, key: string) {
  const v = String(formData.get(key) ?? "").trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function float(formData: FormData, key: string) {
  const v = String(formData.get(key) ?? "").trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function dateOnly(formData: FormData, key: string) {
  const v = String(formData.get(key) ?? "").trim();
  return v ? new Date(v) : null;
}

// saveUploadedPhoto โยน Error ได้ (ชนิดไฟล์ไม่รองรับ/ไฟล์ใหญ่เกิน/อัปโหลดล้มเหลว) — ถ้าไม่ดัก
// การอัปเดตทั้งฟอร์ม (เช่น ชื่อทีม) จะพังไปด้วยเพราะ Server Action โยน error ที่ไม่มีใครจับ
// จึงถือว่า "อัปโหลดโลโก้ไม่สำเร็จ" เท่ากับ "ไม่ได้แนบโลโก้ใหม่" แล้วให้ฟิลด์อื่นบันทึกต่อไปได้ตามปกติ
async function trySaveUploadedPhoto(file: File | null): Promise<string | null> {
  try {
    return await saveUploadedPhoto(file);
  } catch (err) {
    console.error("อัปโหลดโลโก้ไม่สำเร็จ:", err);
    return null;
  }
}

// ===== ทีม =====

export async function createTeam(formData: FormData) {
  await requireAdminOrStaff();

  const name = String(formData.get("name") ?? "").trim();
  const groupName = String(formData.get("groupName") ?? "").trim();

  if (!name) {
    throw new Error("กรุณากรอกชื่อทีม");
  }

  const logoUrl = await trySaveUploadedPhoto(formData.get("logo") as File | null);

  await prisma.g15Team.create({
    data: {
      name,
      groupName: groupName || null,
      logoUrl,
    },
  });

  revalidateG15();
}

export async function updateTeam(formData: FormData) {
  await requireAdminOrStaff();

  const id = Number(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim();
  const groupName = String(formData.get("groupName") ?? "").trim();

  if (!name) {
    throw new Error("กรุณากรอกชื่อทีม");
  }

  const newLogoUrl = await trySaveUploadedPhoto(formData.get("logo") as File | null);

  await prisma.g15Team.update({
    where: { id },
    data: {
      name,
      groupName: groupName || null,
      ...(newLogoUrl ? { logoUrl: newLogoUrl } : {}),
    },
  });

  revalidateG15(id);
}

export async function deleteTeam(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));

  await prisma.g15Team.delete({ where: { id } });

  revalidateG15();
}

// ===== นัดการแข่งขัน =====

function stageOf(formData: FormData): G15Stage {
  return String(formData.get("stage") ?? "") === "NATIONAL" ? "NATIONAL" : "REGIONAL";
}

// สกอร์ + จุดโทษจากฟอร์ม — เว้นว่างทั้งสองช่อง = ยังไม่แข่ง (SCHEDULED), กรอกครบ = จบแล้ว (FINISHED)
// ยกเว้นกดปุ่ม "อัปเดตสด" (ส่ง final=0) = กำลังแข่ง (LIVE) — โชว์สกอร์สดหน้าเว็บแต่ยังไม่นับในตารางคะแนน/สถิติ
// จุดโทษเก็บเฉพาะนัดน็อกเอาต์ที่เสมอในเวลาเท่านั้น นัดอื่นล้างทิ้งเสมอ กันค่าค้างจากการแก้สกอร์ทีหลัง
function parseResult(formData: FormData, round: string) {
  const homeScore = int(formData, "homeScore");
  const awayScore = int(formData, "awayScore");
  if ((homeScore == null) !== (awayScore == null)) {
    throw new Error("กรุณากรอกสกอร์ให้ครบทั้งสองทีม (หรือเว้นว่างทั้งคู่ถ้ายังไม่แข่ง)");
  }
  if ((homeScore != null && homeScore < 0) || (awayScore != null && awayScore < 0)) {
    throw new Error("สกอร์ต้องไม่ติดลบ");
  }
  const isDrawnKnockout = homeScore != null && homeScore === awayScore && isKnockoutRound(round);
  const homePenalty = isDrawnKnockout ? int(formData, "homePenalty") : null;
  const awayPenalty = isDrawnKnockout ? int(formData, "awayPenalty") : null;
  if (isDrawnKnockout && homePenalty != null && homePenalty === awayPenalty) {
    throw new Error("ผลดวลจุดโทษต้องมีผู้ชนะ");
  }
  const isLiveUpdate = String(formData.get("final") ?? "") === "0";
  return {
    homeScore,
    awayScore,
    homePenalty: homePenalty != null && awayPenalty != null ? homePenalty : null,
    awayPenalty: homePenalty != null && awayPenalty != null ? awayPenalty : null,
    status: homeScore != null && awayScore != null ? (isLiveUpdate ? "LIVE" : "FINISHED") : "SCHEDULED",
  };
}

// บันทึกผลอย่างเดียว (ช่องสกอร์ในแถวรายการนัดของหน้าจัดการ + หัวหน้ารายละเอียดนัด) — ไม่ต้องเปิดฟอร์มแก้ไขเต็ม
export async function updateMatchScore(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = Number(formData.get("id"));
    const match = await prisma.g15Match.findUnique({ where: { id }, select: { round: true } });
    if (!match) throw new Error("ไม่พบนัดการแข่งขัน");

    await prisma.g15Match.update({ where: { id }, data: parseResult(formData, match.round) });

    revalidateG15(undefined, id);
  });
}

export async function createMatch(formData: FormData) {
  await requireAdminOrStaff();

  const stage = stageOf(formData);
  const round = String(formData.get("round") ?? "").trim();
  const venue = String(formData.get("venue") ?? "").trim();
  const matchDateRaw = String(formData.get("matchDate") ?? "").trim();
  const homeTeamId = Number(formData.get("homeTeamId"));
  const awayTeamId = Number(formData.get("awayTeamId"));

  if (!round || !homeTeamId || !awayTeamId) {
    throw new Error("กรุณากรอกรอบการแข่งขันและเลือกทีมเหย้า/ทีมเยือน");
  }
  if (homeTeamId === awayTeamId) {
    throw new Error("ทีมเหย้าและทีมเยือนต้องไม่ใช่ทีมเดียวกัน");
  }
  if (stage === "NATIONAL" && !NATIONAL_ROUNDS.includes(round)) {
    throw new Error("รอบการแข่งขันไม่ถูกต้อง");
  }

  await prisma.g15Match.create({
    data: {
      stage,
      matchNo: int(formData, "matchNo"),
      round,
      venue: venue || null,
      matchDate: parseBangkokDateTimeLocal(matchDateRaw),
      homeTeamId,
      awayTeamId,
    },
  });

  revalidateG15();
}

export async function updateMatch(formData: FormData) {
  await requireAdminOrStaff();

  const id = Number(formData.get("id"));
  const round = String(formData.get("round") ?? "").trim();
  const venue = String(formData.get("venue") ?? "").trim();
  const matchDateRaw = String(formData.get("matchDate") ?? "").trim();
  const homeTeamId = Number(formData.get("homeTeamId"));
  const awayTeamId = Number(formData.get("awayTeamId"));

  if (!round || !homeTeamId || !awayTeamId) {
    throw new Error("กรุณากรอกรอบการแข่งขันและเลือกทีมเหย้า/ทีมเยือน");
  }
  if (homeTeamId === awayTeamId) {
    throw new Error("ทีมเหย้าและทีมเยือนต้องไม่ใช่ทีมเดียวกัน");
  }

  // ฟอร์มแก้ไขของรอบชิงแชมป์ประเทศไม่มีช่องสกอร์ (บันทึกผลผ่าน updateMatchScore แยก) — ไม่แตะสกอร์เดิมถ้าไม่ได้ส่งมา
  const result = formData.has("homeScore") ? parseResult(formData, round) : {};

  await prisma.g15Match.update({
    where: { id },
    data: {
      round,
      venue: venue || null,
      matchDate: parseBangkokDateTimeLocal(matchDateRaw),
      homeTeamId,
      awayTeamId,
      ...(formData.has("matchNo") ? { matchNo: int(formData, "matchNo") } : {}),
      ...result,
    },
  });

  revalidateG15();
}

export async function deleteMatch(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));

  await prisma.g15Match.delete({ where: { id } });

  revalidateG15();
}

// ===== รอบชิงแชมป์ประเทศ =====

// จัดกลุ่ม A/B (ช่อง slot_A_1 ... slot_B_4 = teamId) — บันทึกทั้งผังในครั้งเดียว แทนการไล่แก้ทีละทีม
export async function saveNationalGroups(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(() => saveNationalGroupsInner(formData));
}

async function saveNationalGroupsInner(formData: FormData) {
  const assignments: { teamId: number; group: string; seed: number }[] = [];
  for (const group of NATIONAL_GROUPS) {
    for (const seed of NATIONAL_SEEDS) {
      const teamId = int(formData, `slot_${group}_${seed}`);
      if (teamId) assignments.push({ teamId, group, seed });
    }
  }
  const ids = assignments.map((a) => a.teamId);
  if (new Set(ids).size !== ids.length) {
    throw new Error("มีทีมซ้ำกันในผังการแข่งขัน — แต่ละทีมอยู่ได้ตำแหน่งเดียว");
  }

  await prisma.$transaction([
    prisma.g15Team.updateMany({ data: { nationalGroup: null, nationalSeed: null } }),
    ...assignments.map((a) =>
      prisma.g15Team.update({ where: { id: a.teamId }, data: { nationalGroup: a.group, nationalSeed: a.seed } }),
    ),
  ]);

  revalidateG15();
}

// สร้างนัดน็อกเอาต์อัตโนมัติจากผลจริง — phase "SEMI" ใช้ที่ 1-2 ของแต่ละกลุ่ม, "FINAL" ใช้ผลรอบรองฯ (ชิงที่ 3 + ชิงชนะเลิศ)
// สร้างเฉพาะคู่ที่รู้ทีมครบแล้วและยังไม่มีนัดในระบบ (กดซ้ำได้ ไม่สร้างนัดซ้ำ) — วัน/เวลา/สนามกรอกตอนนี้หรือแก้ทีหลังก็ได้
export async function generateKnockoutMatches(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(() => generateKnockoutMatchesInner(formData));
}

async function generateKnockoutMatchesInner(formData: FormData) {  const phase = String(formData.get("phase") ?? "");
  const keys = phase === "SEMI" ? ["SF1", "SF2"] : phase === "FINAL" ? ["THIRD", "FINAL"] : [];
  if (keys.length === 0) throw new Error("ไม่รู้จักรอบที่ต้องการสร้าง");

  const [teams, matches] = await Promise.all([
    prisma.g15Team.findMany(),
    prisma.g15Match.findMany({ where: { stage: "NATIONAL" } }),
  ]);
  const ties = getNationalBracket(teams, matches).filter((t) => keys.includes(t.key));

  const ready = ties.filter((t) => t.matchId == null && t.home.team && t.away.team);
  if (ready.length === 0) {
    throw new Error(
      phase === "SEMI"
        ? "ยังสร้างคู่รอบรองฯ ไม่ได้ — ต้องบันทึกผลรอบแบ่งกลุ่มให้ครบทุกนัดก่อน (หรือสร้างไว้แล้ว)"
        : "ยังสร้างนัดชิงฯ ไม่ได้ — ต้องบันทึกผลรอบรองฯ ให้ได้ผู้ชนะทั้งสองคู่ก่อน (หรือสร้างไว้แล้ว)",
    );
  }

  await prisma.g15Match.createMany({
    data: ready.map((t) => ({
      stage: "NATIONAL",
      matchNo: t.matchNo,
      round: t.round,
      homeTeamId: t.home.team!.id,
      awayTeamId: t.away.team!.id,
      matchDate: parseBangkokDateTimeLocal(String(formData.get(`matchDate_${t.key}`) ?? "").trim()),
      venue: str(formData, `venue_${t.key}`),
    })),
  });

  revalidateG15();
}

// ===== นักกีฬา =====
// หมายเหตุ: ไม่รับ/ไม่แก้ไข idCardNumber, passportNumber ผ่านฟอร์มนี้ — ข้อมูลอ่อนไหวคงไว้เฉพาะที่นำเข้าจากทะเบียนทางการเท่านั้น

export async function createPlayer(formData: FormData) {
  await requireAdminOrStaff();
  const teamId = Number(formData.get("teamId"));
  const firstNameTh = String(formData.get("firstNameTh") ?? "").trim();
  const lastNameTh = String(formData.get("lastNameTh") ?? "").trim();

  if (!teamId || !firstNameTh || !lastNameTh) {
    throw new Error("กรุณากรอกชื่อ-นามสกุลนักกีฬา");
  }

  await prisma.g15Player.create({
    data: {
      teamId,
      firstNameTh,
      lastNameTh,
      no: int(formData, "no"),
      firstNameEn: str(formData, "firstNameEn"),
      lastNameEn: str(formData, "lastNameEn"),
      nationality: str(formData, "nationality"),
      jerseyName: str(formData, "jerseyName"),
      jerseyNumber: int(formData, "jerseyNumber"),
      position: str(formData, "position"),
      dob: dateOnly(formData, "dob"),
      weightKg: float(formData, "weightKg"),
      heightCm: float(formData, "heightCm"),
    },
  });

  revalidateG15(teamId);
}

export async function updatePlayer(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const teamId = Number(formData.get("teamId"));
  const firstNameTh = String(formData.get("firstNameTh") ?? "").trim();
  const lastNameTh = String(formData.get("lastNameTh") ?? "").trim();

  if (!firstNameTh || !lastNameTh) {
    throw new Error("กรุณากรอกชื่อ-นามสกุลนักกีฬา");
  }
  // แนบรูปใหม่ = เปลี่ยนรูป, ไม่แนบ = คงรูปเดิม (รูปที่อัปโหลดจากหน้านี้ไม่ได้ไดคัทพื้นหลังอัตโนมัติ)
  const photoUrl = await trySaveUploadedPhoto(formData.get("photo") as File | null);

  await prisma.g15Player.update({
    where: { id },
    data: {
      ...(photoUrl ? { photoUrl } : {}),
      firstNameTh,
      lastNameTh,
      no: int(formData, "no"),
      firstNameEn: str(formData, "firstNameEn"),
      lastNameEn: str(formData, "lastNameEn"),
      nationality: str(formData, "nationality"),
      jerseyName: str(formData, "jerseyName"),
      jerseyNumber: int(formData, "jerseyNumber"),
      position: str(formData, "position"),
      dob: dateOnly(formData, "dob"),
      weightKg: float(formData, "weightKg"),
      heightCm: float(formData, "heightCm"),
    },
  });

  revalidateG15(teamId);
}

export async function deletePlayer(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const teamId = Number(formData.get("teamId"));

  await prisma.g15Player.delete({ where: { id } });

  revalidateG15(teamId);
}

// ===== เจ้าหน้าที่ =====

export async function createOfficial(formData: FormData) {
  await requireAdminOrStaff();
  const teamId = Number(formData.get("teamId"));
  const firstNameTh = String(formData.get("firstNameTh") ?? "").trim();
  const lastNameTh = String(formData.get("lastNameTh") ?? "").trim();

  if (!teamId || !firstNameTh || !lastNameTh) {
    throw new Error("กรุณากรอกชื่อ-นามสกุลเจ้าหน้าที่");
  }

  await prisma.g15Official.create({
    data: {
      teamId,
      firstNameTh,
      lastNameTh,
      no: int(formData, "no"),
      firstNameEn: str(formData, "firstNameEn"),
      lastNameEn: str(formData, "lastNameEn"),
      gender: str(formData, "gender"),
      nationality: str(formData, "nationality"),
      role: str(formData, "role"),
      dob: dateOnly(formData, "dob"),
      coachingLicense: str(formData, "coachingLicense"),
    },
  });

  revalidateG15(teamId);
}

export async function updateOfficial(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const teamId = Number(formData.get("teamId"));
  const firstNameTh = String(formData.get("firstNameTh") ?? "").trim();
  const lastNameTh = String(formData.get("lastNameTh") ?? "").trim();

  if (!firstNameTh || !lastNameTh) {
    throw new Error("กรุณากรอกชื่อ-นามสกุลเจ้าหน้าที่");
  }
  const photoUrl = await trySaveUploadedPhoto(formData.get("photo") as File | null);

  await prisma.g15Official.update({
    where: { id },
    data: {
      ...(photoUrl ? { photoUrl } : {}),
      firstNameTh,
      lastNameTh,
      no: int(formData, "no"),
      firstNameEn: str(formData, "firstNameEn"),
      lastNameEn: str(formData, "lastNameEn"),
      gender: str(formData, "gender"),
      nationality: str(formData, "nationality"),
      role: str(formData, "role"),
      dob: dateOnly(formData, "dob"),
      coachingLicense: str(formData, "coachingLicense"),
    },
  });

  revalidateG15(teamId);
}

export async function deleteOfficial(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const teamId = Number(formData.get("teamId"));

  await prisma.g15Official.delete({ where: { id } });

  revalidateG15(teamId);
}

// ===== รายละเอียดนัดการแข่งขัน (ทีมงานผู้ตัดสิน / ผู้ทำประตู / เปลี่ยนตัว / ใบเหลือง-ใบแดง) =====
// จากใบรายงานผู้ตัดสินของแต่ละนัด — เก็บแยกจาก homeScore/awayScore ที่ใช้คำนวณตารางคะแนน

export async function updateMatchOfficials(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));

  await prisma.g15Match.update({
    where: { id },
    data: {
      referee: str(formData, "referee"),
      assistantReferee1: str(formData, "assistantReferee1"),
      assistantReferee2: str(formData, "assistantReferee2"),
      fourthOfficial: str(formData, "fourthOfficial"),
      matchCommissioner: str(formData, "matchCommissioner"),
      refereeAssessor: str(formData, "refereeAssessor"),
      generalCoordinator: str(formData, "generalCoordinator"),
      assistantGeneralCoordinator: str(formData, "assistantGeneralCoordinator"),
      firstHalfHomeScore: int(formData, "firstHalfHomeScore"),
      firstHalfAwayScore: int(formData, "firstHalfAwayScore"),
      secondHalfHomeScore: int(formData, "secondHalfHomeScore"),
      secondHalfAwayScore: int(formData, "secondHalfAwayScore"),
    },
  });

  revalidateG15(undefined, id);
}

// เลือกได้ 2 ทาง: เลือกนักกีฬาจากทะเบียน (ผูก player_id ให้อัตโนมัติ) หรือกรอกทีม/ชื่อเอง — ถ้าเลือกจากทะเบียน ค่าที่เลือกเป็นหลัก
async function resolveGoalData(formData: FormData) {
  const playerId = int(formData, "playerId");
  if (playerId) {
    const player = await prisma.g15Player.findUnique({ where: { id: playerId } });
    if (!player) throw new Error("ไม่พบนักกีฬาที่เลือกในทะเบียน");
    return {
      teamId: player.teamId,
      playerId: player.id,
      playerName: `${player.firstNameTh} ${player.lastNameTh}`,
      jerseyNumber: player.jerseyNumber,
    };
  }

  const teamId = Number(formData.get("teamId"));
  const playerName = String(formData.get("playerName") ?? "").trim();
  if (!teamId || !playerName) {
    throw new Error("กรุณาเลือกนักกีฬาจากทะเบียน หรือเลือกทีมและกรอกชื่อผู้ทำประตูเอง");
  }
  return { teamId, playerId: null, playerName, jerseyNumber: int(formData, "jerseyNumber") };
}

// เพิ่มผู้ทำประตูหลายคนพร้อมกันจากแถวในหน้าเดียว (ไม่ต้องเปิด modal ทีละคน) — แต่ละแถวต้องเลือกนักกีฬาจากทะเบียน
// (ไลน์อัพของนัดนั้นถ้ามี ไม่งั้นทั้งทีม) แถวไหนไม่ได้เลือกนักกีฬาจะถูกข้ามไปเฉยๆ ไม่ error
export async function createGoalsBulk(formData: FormData) {
  await requireAdminOrStaff();
  const matchId = Number(formData.get("matchId"));
  if (!matchId) throw new Error("ไม่พบนัดการแข่งขัน");

  const rows: { playerId: number; minute: number | null }[] = [];
  let i = 0;
  while (formData.has(`playerId_${i}`)) {
    const playerId = int(formData, `playerId_${i}`);
    if (playerId) rows.push({ playerId, minute: int(formData, `minute_${i}`) });
    i++;
  }

  if (rows.length > 0) {
    const players = await prisma.g15Player.findMany({ where: { id: { in: rows.map((r) => r.playerId) } } });
    const playerById = new Map(players.map((p) => [p.id, p]));
    const data = rows.flatMap((r) => {
      const p = playerById.get(r.playerId);
      if (!p) return [];
      return [
        {
          matchId,
          teamId: p.teamId,
          playerId: p.id,
          playerName: `${p.firstNameTh} ${p.lastNameTh}`,
          jerseyNumber: p.jerseyNumber,
          minute: r.minute,
        },
      ];
    });
    if (data.length > 0) await prisma.g15Goal.createMany({ data });
  }

  revalidateG15(undefined, matchId);
}

export async function updateGoal(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const matchId = Number(formData.get("matchId"));
  const goalData = await resolveGoalData(formData);

  await prisma.g15Goal.update({
    where: { id },
    data: { ...goalData, ...minuteFields(formData) },
  });

  revalidateG15(undefined, matchId);
}

export async function deleteGoal(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const matchId = Number(formData.get("matchId"));

  await prisma.g15Goal.delete({ where: { id } });

  revalidateG15(undefined, matchId);
}

// เพิ่มการเปลี่ยนตัวหลายรายการพร้อมกัน — เข้า/ออก เลือกจากทะเบียนนักกีฬาทั้งคู่ ไม่ใช่กรอกชื่อเอง
export async function createSubstitutionsBulk(formData: FormData) {
  await requireAdminOrStaff();
  const matchId = Number(formData.get("matchId"));
  if (!matchId) throw new Error("ไม่พบนัดการแข่งขัน");

  const rows: { inId: number; outId: number; minute: number | null }[] = [];
  let i = 0;
  while (formData.has(`inPlayerId_${i}`)) {
    const inId = int(formData, `inPlayerId_${i}`);
    const outId = int(formData, `outPlayerId_${i}`);
    if (inId && outId) rows.push({ inId, outId, minute: int(formData, `minute_${i}`) });
    i++;
  }

  if (rows.length > 0) {
    const ids = Array.from(new Set(rows.flatMap((r) => [r.inId, r.outId])));
    const players = await prisma.g15Player.findMany({ where: { id: { in: ids } } });
    const playerById = new Map(players.map((p) => [p.id, p]));
    const data = rows.flatMap((r) => {
      const pin = playerById.get(r.inId);
      const pout = playerById.get(r.outId);
      if (!pin || !pout) return [];
      return [
        {
          matchId,
          teamId: pin.teamId,
          minute: r.minute,
          playerInName: `${pin.firstNameTh} ${pin.lastNameTh}`,
          playerInNumber: pin.jerseyNumber,
          playerOutName: `${pout.firstNameTh} ${pout.lastNameTh}`,
          playerOutNumber: pout.jerseyNumber,
        },
      ];
    });
    if (data.length > 0) await prisma.g15Substitution.createMany({ data });
  }

  revalidateG15(undefined, matchId);
}

export async function updateSubstitution(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const matchId = Number(formData.get("matchId"));
  const teamId = Number(formData.get("teamId"));
  const playerInName = String(formData.get("playerInName") ?? "").trim();
  const playerOutName = String(formData.get("playerOutName") ?? "").trim();

  if (!teamId || !playerInName || !playerOutName) {
    throw new Error("กรุณาเลือกทีมและกรอกชื่อผู้เล่นที่เปลี่ยนตัวเข้า-ออก");
  }

  await prisma.g15Substitution.update({
    where: { id },
    data: {
      teamId,
      ...minuteFields(formData),
      playerInName,
      playerInNumber: int(formData, "playerInNumber"),
      playerOutName,
      playerOutNumber: int(formData, "playerOutNumber"),
    },
  });

  revalidateG15(undefined, matchId);
}

export async function deleteSubstitution(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const matchId = Number(formData.get("matchId"));

  await prisma.g15Substitution.delete({ where: { id } });

  revalidateG15(undefined, matchId);
}

// เพิ่มใบเหลือง/ใบแดงหลายใบพร้อมกัน — เลือกผู้รับจากทะเบียนนักกีฬาหรือเจ้าหน้าที่ทีม
// ค่า holder_i เข้ารหัสเป็น "player:<id>" หรือ "official:<id>" เพื่อรู้ว่าจะ query ตารางไหน
export async function createCardsBulk(formData: FormData) {
  await requireAdminOrStaff();
  const matchId = Number(formData.get("matchId"));
  if (!matchId) throw new Error("ไม่พบนัดการแข่งขัน");

  const rows: { holder: string; cardType: string; minute: number | null; reason: string | null }[] = [];
  let i = 0;
  while (formData.has(`holder_${i}`)) {
    const holder = String(formData.get(`holder_${i}`) ?? "").trim();
    const cardType = String(formData.get(`cardType_${i}`) ?? "").trim();
    if (holder && cardType) {
      rows.push({ holder, cardType, minute: int(formData, `minute_${i}`), reason: str(formData, `reason_${i}`) });
    }
    i++;
  }

  if (rows.length > 0) {
    const playerIds = rows.filter((r) => r.holder.startsWith("player:")).map((r) => Number(r.holder.slice(7)));
    const officialIds = rows.filter((r) => r.holder.startsWith("official:")).map((r) => Number(r.holder.slice(9)));
    const [players, officials] = await Promise.all([
      playerIds.length ? prisma.g15Player.findMany({ where: { id: { in: playerIds } } }) : Promise.resolve([]),
      officialIds.length ? prisma.g15Official.findMany({ where: { id: { in: officialIds } } }) : Promise.resolve([]),
    ]);
    const playerById = new Map(players.map((p) => [p.id, p]));
    const officialById = new Map(officials.map((o) => [o.id, o]));

    const data = rows.flatMap((r) => {
      if (r.holder.startsWith("player:")) {
        const p = playerById.get(Number(r.holder.slice(7)));
        if (!p) return [];
        return [
          {
            matchId,
            teamId: p.teamId,
            holderName: `${p.firstNameTh} ${p.lastNameTh}`,
            holderNumber: p.jerseyNumber,
            holderRole: "PLAYER",
            cardType: r.cardType,
            minute: r.minute,
            reason: r.reason,
          },
        ];
      }
      if (r.holder.startsWith("official:")) {
        const o = officialById.get(Number(r.holder.slice(9)));
        if (!o) return [];
        return [
          {
            matchId,
            teamId: o.teamId,
            holderName: `${o.firstNameTh} ${o.lastNameTh}`,
            holderNumber: null,
            holderRole: "OFFICIAL",
            cardType: r.cardType,
            minute: r.minute,
            reason: r.reason,
          },
        ];
      }
      return [];
    });
    if (data.length > 0) await prisma.g15Card.createMany({ data });
  }

  revalidateG15(undefined, matchId);
}

export async function updateCard(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const matchId = Number(formData.get("matchId"));
  const teamId = Number(formData.get("teamId"));
  const holderName = String(formData.get("holderName") ?? "").trim();
  const cardType = String(formData.get("cardType") ?? "").trim();

  if (!teamId || !holderName || !cardType) {
    throw new Error("กรุณาเลือกทีม กรอกชื่อ และเลือกประเภทใบ");
  }

  await prisma.g15Card.update({
    where: { id },
    data: {
      teamId,
      holderName,
      holderNumber: int(formData, "holderNumber"),
      holderRole: str(formData, "holderRole") ?? "PLAYER",
      cardType,
      ...minuteFields(formData),
      reason: str(formData, "reason"),
    },
  });

  revalidateG15(undefined, matchId);
}

export async function deleteCard(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const matchId = Number(formData.get("matchId"));

  await prisma.g15Card.delete({ where: { id } });

  revalidateG15(undefined, matchId);
}

// ===== ไลน์อัพ =====
// บันทึกไลน์อัพทั้งสองทีมในครั้งเดียว — แทนที่ไลน์อัพเดิมของนัดนี้ทั้งหมดด้วยค่าที่ส่งมา
// คืนผลเป็น ActionResult (ไม่ throw) ให้หน้าจอแสดงข้อความผิดพลาดได้จริงบน production
export async function saveLineup(input: {
  matchId: number;
  entries: { playerId: number; status: string }[];
  captains: { teamId: number; playerId: number }[];
}): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(input.matchId);
    const match = await prisma.g15Match.findUnique({
      where: { id: matchId },
      select: { homeTeamId: true, awayTeamId: true },
    });
    if (!match) throw new Error("ไม่พบนัดการแข่งขัน");

    // ใช้รายชื่อนักกีฬาของสองทีมจากฐานข้อมูลเท่านั้น (playerId ที่ไม่ใช่ของสองทีมนี้ถูกตัดทิ้ง)
    const players = await prisma.g15Player.findMany({
      where: { teamId: { in: [match.homeTeamId, match.awayTeamId] } },
      select: { id: true, teamId: true },
    });
    const teamOf = new Map(players.map((p) => [p.id, p.teamId]));
    const statusById = new Map<number, string>();
    for (const e of input.entries ?? []) {
      if (teamOf.has(e.playerId) && (e.status === "STARTING" || e.status === "SUBSTITUTE")) statusById.set(e.playerId, e.status);
    }

    const captainByTeam = new Map<number, number>();
    for (const c of input.captains ?? []) {
      if (teamOf.get(c.playerId) !== c.teamId) continue;
      if (statusById.get(c.playerId) !== "STARTING") throw new Error("กัปตันต้องเป็นผู้เล่นตัวจริงเท่านั้น");
      captainByTeam.set(c.teamId, c.playerId);
    }

    const rows = [...statusById].map(([playerId, status]) => {
      const teamId = teamOf.get(playerId)!;
      return { matchId, teamId, playerId, status, isCaptain: captainByTeam.get(teamId) === playerId };
    });

    await prisma.$transaction([
      prisma.g15Lineup.deleteMany({ where: { matchId } }),
      ...(rows.length > 0 ? [prisma.g15Lineup.createMany({ data: rows })] : []),
    ]);
    revalidateG15(undefined, matchId);
  });
}

// ===== ทีมยอดเยี่ยมประจำรอบ =====
// ช่อง player_<slot> = playerId (เว้นว่างได้) — แทนที่ผังเดิมของรอบนั้นทั้งชุดในครั้งเดียว
export async function saveTeamOfRound(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const stage = stageOf(formData);
    const rows = TEAM_OF_ROUND_SLOTS.flatMap(({ slot }) => {
      const playerId = int(formData, `player_${slot}`);
      return playerId ? [{ stage, slot, playerId }] : [];
    });
    const ids = rows.map((r) => r.playerId);
    if (new Set(ids).size !== ids.length) throw new Error("เลือกนักกีฬาคนเดียวกันซ้ำหลายตำแหน่ง");

    await prisma.$transaction([
      prisma.g15AllStar.deleteMany({ where: { stage } }),
      ...(rows.length > 0 ? [prisma.g15AllStar.createMany({ data: rows })] : []),
    ]);

    revalidateG15();
  });
}

// ===== รางวัลประจำทัวร์นาเมนต์ + ทีมยอดเยี่ยม (Best XI 4-3-3 holding) =====
// ฟอร์มเดียว: winner_<KEY> (ส่งซ้ำได้หลายค่า = ผู้ได้รับรางวัลร่วม) + note_<KEY>, xi_<SLOT> = playerId · ไม่มีค่า = ยังไม่ประกาศ
// รางวัลทีม (ชนะเลิศ/รองฯ/ที่ 3) มีได้ทีมเดียว · รางวัลส่วนบุคคลมีผู้ได้รับร่วมได้ (เช่น ดาวซัลโวยิงเท่ากัน)
export async function saveAwards(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const awards = ALL_AWARDS.map((a) => {
      const ids = [
        ...new Set(
          formData
            .getAll(`winner_${a.key}`)
            .map((v) => Number(v))
            .filter((n) => Number.isInteger(n) && n > 0),
        ),
      ];
      return { def: a, ids: a.kind === "team" ? ids.slice(0, 1) : ids, note: str(formData, `note_${a.key}`) };
    });

    const xi = BEST_XI_SLOTS.flatMap(({ slot }) => {
      const playerId = int(formData, `xi_${slot}`);
      return playerId ? [{ stage: BEST_XI_STAGE, slot, playerId }] : [];
    });
    const xiIds = xi.map((r) => r.playerId);
    if (new Set(xiIds).size !== xiIds.length) throw new Error("ทีมยอดเยี่ยม: เลือกนักกีฬาคนเดียวกันซ้ำหลายตำแหน่ง");

    // ตรวจว่า id ที่ส่งมามีอยู่จริงตามชนิดรางวัล
    const ids = (kind: string) => awards.filter((a) => a.def.kind === kind).flatMap((a) => a.ids);
    const [players, officials, teams] = await Promise.all([
      prisma.g15Player.findMany({ where: { id: { in: [...ids("player"), ...xiIds] } }, select: { id: true } }),
      prisma.g15Official.findMany({ where: { id: { in: ids("official") } }, select: { id: true } }),
      prisma.g15Team.findMany({ where: { id: { in: ids("team") } }, select: { id: true } }),
    ]);
    const exists = { player: new Set(players.map((p) => p.id)), official: new Set(officials.map((o) => o.id)), team: new Set(teams.map((t) => t.id)) };
    for (const a of awards) {
      for (const id of a.ids) if (!exists[a.def.kind].has(id)) throw new Error(`${a.def.th}: ไม่พบรายชื่อที่เลือก`);
    }
    for (const id of xiIds) if (!exists.player.has(id)) throw new Error("ทีมยอดเยี่ยม: ไม่พบนักกีฬาที่เลือก");

    const teamIds = ids("team");
    if (new Set(teamIds).size !== teamIds.length) throw new Error("รางวัลทีม: เลือกทีมเดียวกันซ้ำหลายอันดับ");

    // 1 แถวต่อผู้ได้รับรางวัล 1 คน (ข้อความประกอบใช้ร่วมกันทุกคนในรางวัลเดียวกัน)
    const rows = awards.flatMap((a) =>
      a.ids.map((id) => ({
        key: a.def.key,
        playerId: a.def.kind === "player" ? id : null,
        officialId: a.def.kind === "official" ? id : null,
        teamId: a.def.kind === "team" ? id : null,
        note: a.note,
      })),
    );

    await prisma.$transaction([
      prisma.g15Award.deleteMany({ where: { key: { in: ALL_AWARDS.map((a) => a.key) } } }),
      ...(rows.length > 0 ? [prisma.g15Award.createMany({ data: rows })] : []),
      prisma.g15AllStar.deleteMany({ where: { stage: BEST_XI_STAGE } }),
      ...(xi.length > 0 ? [prisma.g15AllStar.createMany({ data: xi })] : []),
    ]);

    updateTag("g15");
    revalidatePath("/g15-womens-series/awards");
    revalidatePath("/g15-womens-series/manage/awards");
    revalidatePath("/g15-womens-series");
  });
}

// ===== อยู่/ไม่อยู่ในรายชื่อส่งแข่งปัจจุบัน =====
// ไม่ลบนักกีฬา/เจ้าหน้าที่ที่หลุดจากรายชื่อ (ไลน์อัพ/ประตูรอบก่อนยังอ้างถึงอยู่) แค่ซ่อนจากหน้าทีมและตัวเลือกไลน์อัพ
export async function setPlayerActive(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const teamId = Number(formData.get("teamId"));
  await prisma.g15Player.update({ where: { id }, data: { isActive: formData.get("active") === "1" } });
  revalidateG15(teamId);
}

export async function setOfficialActive(formData: FormData) {
  await requireAdminOrStaff();
  const id = Number(formData.get("id"));
  const teamId = Number(formData.get("teamId"));
  await prisma.g15Official.update({ where: { id }, data: { isActive: formData.get("active") === "1" } });
  revalidateG15(teamId);
}

// ===== นาฬิกาเกมสด =====
// ลำดับ: PRE → (เริ่มครึ่งแรก) FIRST_HALF → (จบครึ่งแรก) HALF_TIME → (เริ่มครึ่งหลัง) SECOND_HALF → (จบเกม) FULL_TIME
// รอบน็อกเอาต์ที่เสมอเมื่อจบ 90 นาที: SECOND_HALF → (จบเวลาปกติ) PENALTIES → (จบการดวลจุดโทษ) FULL_TIME — ไม่มีต่อเวลา
// UNDO = ย้อนกลับหนึ่งขั้น (กดผิด) — เคลียร์เวลาของขั้นที่ย้อนออก
const CLOCK_NEXT: Record<string, { from: string; to: string }> = {
  START_1: { from: "PRE", to: "FIRST_HALF" },
  END_1: { from: "FIRST_HALF", to: "HALF_TIME" },
  START_2: { from: "HALF_TIME", to: "SECOND_HALF" },
  END_2: { from: "SECOND_HALF", to: "FULL_TIME" },
};

// เวลาที่แอดมินกดปุ่มจริง (ส่งมาจากหน้าจอ เทียบกับนาฬิกาเซิร์ฟเวอร์แล้ว) — ใช้แทนเวลาที่คำขอมาถึง
// เพื่อให้เวลาเริ่มครึ่งตรงกับตอนกด แม้เน็ตช้า/คำสั่งต่อคิว/เซิร์ฟเวอร์ตื่นช้า · ค่าเพี้ยนเกิน 60 วินาทีใช้เวลาเซิร์ฟเวอร์แทน
function pressedAt(formData: FormData) {
  const at = Number(formData.get("at"));
  const now = Date.now();
  return Number.isFinite(at) && at > 0 && Math.abs(now - at) <= 60_000 ? new Date(Math.min(at, now)) : new Date(now);
}

export async function controlMatchClock(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = Number(formData.get("id"));
    const op = String(formData.get("op") ?? "");
    const now = pressedAt(formData);
    // ถามนัดกับจำนวนลูกจุดโทษพร้อมกัน (ปุ่มนี้กดระหว่างแข่งสด)
    const [match, kickCount] = await Promise.all([prisma.g15Match.findUnique({ where: { id } }), prisma.g15PenaltyKick.count({ where: { matchId: id } })]);
    if (!match) throw new Error("ไม่พบนัดการแข่งขัน");

    if (op === "UNDO" && match.clockPhase === "PENALTIES") {
      if (kickCount > 0) throw new Error("มีการบันทึกลูกจุดโทษแล้ว — กด \"ย้อนลูกล่าสุด\" ให้หมดก่อน แล้วค่อยย้อนขั้น");
      await prisma.g15Match.update({
        where: { id },
        data: { clockPhase: "SECOND_HALF", secondHalfEndedAt: null, status: "LIVE", homePenalty: null, awayPenalty: null },
      });
      revalidateG15(undefined, id);
      return;
    }
    // จบเกมที่ตัดสินด้วยจุดโทษ → ย้อนกลับไปช่วงดวลจุดโทษ (ลูกที่บันทึกไว้ยังอยู่ครบ)
    if (op === "UNDO" && match.clockPhase === "FULL_TIME" && kickCount > 0) {
      await prisma.g15Match.update({ where: { id }, data: { clockPhase: "PENALTIES", status: "LIVE" } });
      revalidateG15(undefined, id);
      return;
    }

    // จบการดวลจุดโทษ = ผลทางการ (ต้องได้ผู้ชนะแล้ว)
    if (op === "END_PENS") {
      if (match.clockPhase !== "PENALTIES") throw new Error("สถานะเกมเปลี่ยนไปแล้ว — รีเฟรชหน้าแล้วลองอีกครั้ง");
      const state = shootoutState(await shootoutKicks(match));
      if (!state.winner) throw new Error("ยังไม่ได้ผู้ชนะการดวลจุดโทษ");
      await prisma.g15Match.update({
        where: { id },
        data: { clockPhase: "FULL_TIME", status: "FINISHED", homePenalty: state.homeScored, awayPenalty: state.awayScored },
      });
      revalidateG15(undefined, id);
      return;
    }

    if (op === "UNDO") {
      const undo: Record<string, Parameters<typeof prisma.g15Match.update>[0]["data"]> = {
        FIRST_HALF: { clockPhase: "PRE", firstHalfStartedAt: null, status: "SCHEDULED", homeScore: null, awayScore: null },
        HALF_TIME: { clockPhase: "FIRST_HALF", firstHalfEndedAt: null },
        SECOND_HALF: { clockPhase: "HALF_TIME", secondHalfStartedAt: null },
        FULL_TIME: { clockPhase: "SECOND_HALF", secondHalfEndedAt: null, status: "LIVE" },
      };
      const data = undo[match.clockPhase];
      if (!data) throw new Error("ยังไม่มีขั้นให้ย้อนกลับ");
      await prisma.g15Match.update({ where: { id }, data });
      revalidateG15(undefined, id);
      return;
    }

    const step = CLOCK_NEXT[op];
    if (!step) throw new Error("คำสั่งไม่ถูกต้อง");
    if (match.clockPhase !== step.from) throw new Error("สถานะเกมเปลี่ยนไปแล้ว — รีเฟรชหน้าแล้วลองอีกครั้ง");

    const home = match.homeScore ?? 0;
    const away = match.awayScore ?? 0;
    const data: Parameters<typeof prisma.g15Match.update>[0]["data"] = { clockPhase: step.to };
    if (op === "START_1") Object.assign(data, { firstHalfStartedAt: now, status: "LIVE", homeScore: home, awayScore: away });
    // จบครึ่งแรก — จดสกอร์ครึ่งแรกไว้ให้ด้วย (ใช้แสดง "ครึ่งแรก x-y" ในหน้ารายละเอียด)
    if (op === "END_1") Object.assign(data, { firstHalfEndedAt: now, firstHalfHomeScore: home, firstHalfAwayScore: away });
    if (op === "START_2") Object.assign(data, { secondHalfStartedAt: now });
    // จบเกม = ผลทางการ (นับในตารางคะแนน)
    if (op === "END_2") Object.assign(data, { secondHalfEndedAt: now, status: "FINISHED", homeScore: home, awayScore: away });
    // รอบน็อกเอาต์เสมอเมื่อจบ 90 นาที → เข้าสู่การดวลจุดโทษทันที (ยังไม่จบเกม จนกว่าจะได้ผู้ชนะ)
    if (op === "END_2" && isKnockoutRound(match.round) && home === away) {
      Object.assign(data, { clockPhase: "PENALTIES", status: "LIVE", homePenalty: 0, awayPenalty: 0 });
    }

    await prisma.g15Match.update({ where: { id }, data });
    revalidateG15(undefined, id);
  });
}

// ===== ลิงก์ถ่ายทอดสด/วิดีโอของนัด =====
// เว้นว่างแล้วบันทึก = ลบลิงก์
export async function updateMatchLiveVideo(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = Number(formData.get("id"));
    const liveVideoUrl = normalizeVideoUrl(String(formData.get("liveVideoUrl") ?? ""));
    await prisma.g15Match.update({ where: { id }, data: { liveVideoUrl } });
    revalidateG15(undefined, id);
  });
}

// ===== ดวลจุดโทษ =====

async function shootoutKicks(match: { id: number; homeTeamId: number }) {
  const kicks = await prisma.g15PenaltyKick.findMany({ where: { matchId: match.id }, orderBy: { order: "asc" } });
  return kicks.map((k) => ({
    id: k.id,
    side: k.teamId === match.homeTeamId ? ("home" as const) : ("away" as const),
    scored: k.scored,
    order: k.order,
    playerName: k.playerName,
  }));
}

// จำนวนลูกที่ยิงเข้าของแต่ละทีม → เก็บที่ homePenalty/awayPenalty ของนัด (หน้าเว็บ/การ์ดแสดง "จุดโทษ x-y" ได้ทันที)
async function syncPenaltyCounts(match: { id: number; homeTeamId: number }) {
  const state = shootoutState(await shootoutKicks(match));
  await prisma.g15Match.update({
    where: { id: match.id },
    data: { homePenalty: state.homeScored, awayPenalty: state.awayScored },
  });
  return state;
}

// บันทึกลูกจุดโทษ 1 ลูก: side = ทีมที่ยิง, scored = เข้า/พลาด, playerId = คนยิง (ไม่บังคับ)
export async function recordPenaltyKick(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = Number(formData.get("id"));
    const match = await prisma.g15Match.findUnique({ where: { id } });
    if (!match) throw new Error("ไม่พบนัดการแข่งขัน");
    if (match.clockPhase !== "PENALTIES") throw new Error("ยังไม่อยู่ในช่วงดวลจุดโทษ — รีเฟรชหน้าแล้วลองอีกครั้ง");
    const before = shootoutState(await shootoutKicks(match));
    if (before.winner) throw new Error("ได้ผู้ชนะแล้ว — กดจบการดวลจุดโทษ หรือย้อนลูกล่าสุดถ้าบันทึกผิด");

    const side = String(formData.get("side")) === "away" ? "away" : "home";
    const teamId = side === "home" ? match.homeTeamId : match.awayTeamId;
    const playerId = int(formData, "playerId");
    const player = playerId != null ? await prisma.g15Player.findFirst({ where: { id: playerId, teamId } }) : null;
    const last = await prisma.g15PenaltyKick.findFirst({ where: { matchId: id }, orderBy: { order: "desc" } });
    await prisma.g15PenaltyKick.create({
      data: {
        matchId: id,
        teamId,
        playerId: player?.id ?? null,
        playerName: player ? playerName(player) : null,
        scored: String(formData.get("scored")) === "1",
        order: (last?.order ?? 0) + 1,
      },
    });
    await syncPenaltyCounts(match);
    revalidateG15(undefined, id);
  });
}

// ย้อนลูกล่าสุด (บันทึกผิด)
export async function undoPenaltyKick(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = Number(formData.get("id"));
    const match = await prisma.g15Match.findUnique({ where: { id } });
    if (!match) throw new Error("ไม่พบนัดการแข่งขัน");
    if (match.clockPhase !== "PENALTIES") throw new Error("จบการดวลจุดโทษแล้ว — กด \"ย้อนขั้น\" ก่อนถ้าต้องแก้");
    const last = await prisma.g15PenaltyKick.findFirst({ where: { matchId: id }, orderBy: { order: "desc" } });
    if (!last) throw new Error("ยังไม่มีลูกที่บันทึก");
    await prisma.g15PenaltyKick.delete({ where: { id: last.id } });
    await syncPenaltyCounts(match);
    revalidateG15(undefined, id);
  });
}

// ทดเวลาบาดเจ็บที่ประกาศของแต่ละครึ่ง (half = 1 | 2) — เว้นว่าง = ยังไม่ประกาศ
export async function setAddedTime(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = Number(formData.get("id"));
    const half = String(formData.get("half"));
    const minutes = int(formData, "minutes");
    if (minutes != null && (minutes < 0 || minutes > 30)) throw new Error("ทดเวลาต้องอยู่ระหว่าง 0-30 นาที");
    await prisma.g15Match.update({
      where: { id },
      data: half === "1" ? { firstHalfAddedTime: minutes } : { secondHalfAddedTime: minutes },
    });
    revalidateG15(undefined, id);
  });
}

// ปุ่ม +1/-1 สกอร์ระหว่างเกม — ขึ้นหน้าเว็บทันที (สถานะ LIVE ยังไม่นับในตารางจนกดจบเกม)
export async function adjustLiveScore(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = Number(formData.get("id"));
    const side = String(formData.get("side"));
    const delta = Number(formData.get("delta")) === -1 ? -1 : 1;
    const match = await prisma.g15Match.findUnique({
      where: { id },
      select: { homeScore: true, awayScore: true, clockPhase: true, homeTeamId: true, awayTeamId: true },
    });
    if (!match) throw new Error("ไม่พบนัดการแข่งขัน");
    const key = side === "away" ? "awayScore" : "homeScore";
    const next = Math.max(0, (match[key] ?? 0) + delta);
    // ลดสกอร์ = ลบประตูล่าสุดของทีมนั้นด้วย (ถ้ามี) ให้สกอร์กับรายชื่อผู้ทำประตูตรงกันเสมอ
    if (delta === -1) {
      const last = await prisma.g15Goal.findFirst({
        where: { matchId: id, teamId: side === "away" ? match.awayTeamId : match.homeTeamId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      });
      if (last) await prisma.g15Goal.delete({ where: { id: last.id } });
    }
    await prisma.g15Match.update({
      where: { id },
      data: {
        [key]: next,
        // อีกฝั่งที่ยังว่างให้เป็น 0 ด้วย สกอร์จะได้แสดงครบคู่
        ...(side === "away" ? { homeScore: match.homeScore ?? 0 } : { awayScore: match.awayScore ?? 0 }),
        ...(match.clockPhase === "FULL_TIME" ? {} : { status: "LIVE" }),
      },
    });
    revalidateG15(undefined, id);
  });
}

// ===== บันทึกเหตุการณ์ระหว่างเกม (ป็อปอัพจากแผงควบคุมเกมสด) =====

async function liveMatchTeams(matchId: number) {
  const match = await prisma.g15Match.findUnique({
    where: { id: matchId },
    select: { homeTeamId: true, awayTeamId: true, clockPhase: true, homeScore: true, awayScore: true },
  });
  if (!match) throw new Error("ไม่พบนัดการแข่งขัน");
  return match;
}

const playerName = (p: { firstNameTh: string; lastNameTh: string }) => `${p.firstNameTh} ${p.lastNameTh}`;

// ประตู: side = ทีมที่ได้ประตู, scorer = คนยิง (ถ้า OG คือผู้เล่นทีมตรงข้าม), assist ไม่บังคับ — บันทึกประตู + เพิ่มสกอร์พร้อมกัน
export async function recordLiveGoal(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(formData.get("id"));
    const side = String(formData.get("side")) === "away" ? "away" : "home";
    const ownGoal = String(formData.get("ownGoal")) === "1";
    const match = await liveMatchTeams(matchId);
    const teamId = side === "home" ? match.homeTeamId : match.awayTeamId;
    const opponentId = side === "home" ? match.awayTeamId : match.homeTeamId;

    const scorerId = int(formData, "scorerId");
    const scorer = scorerId ? await prisma.g15Player.findUnique({ where: { id: scorerId } }) : null;
    if (scorer && scorer.teamId !== (ownGoal ? opponentId : teamId)) {
      throw new Error(ownGoal ? "ประตูตัวเองต้องเลือกผู้เล่นของทีมตรงข้าม" : "ผู้ทำประตูต้องเป็นผู้เล่นของทีมนี้");
    }
    const assistId = ownGoal ? null : int(formData, "assistId");
    const assist = assistId ? await prisma.g15Player.findUnique({ where: { id: assistId } }) : null;
    if (assist && (assist.teamId !== teamId || assist.id === scorer?.id)) throw new Error("ผู้จ่ายบอลไม่ถูกต้อง");

    await prisma.$transaction([
      prisma.g15Goal.create({
        data: {
          matchId,
          teamId,
          playerId: scorer?.id ?? null,
          playerName: scorer ? playerName(scorer) : "ไม่ระบุผู้ทำประตู",
          jerseyNumber: scorer?.jerseyNumber ?? null,
          ...minuteFields(formData),
          isOwnGoal: ownGoal,
          assistPlayerId: assist?.id ?? null,
          assistName: assist ? playerName(assist) : null,
        },
      }),
      // bumpScore = "0" → เติมชื่อผู้ทำประตูให้สกอร์ที่กรอกไว้แล้ว (ผลย้อนหลัง) สกอร์คงเดิม
      ...(String(formData.get("bumpScore") ?? "1") === "0"
        ? []
        : [
            prisma.g15Match.update({
              where: { id: matchId },
              data: {
                homeScore: (match.homeScore ?? 0) + (side === "home" ? 1 : 0),
                awayScore: (match.awayScore ?? 0) + (side === "away" ? 1 : 0),
                ...(match.clockPhase === "FULL_TIME" ? {} : { status: "LIVE" }),
              },
            }),
          ]),
    ]);
    revalidateG15(undefined, matchId);
  });
}

// ใบเหลือง/ใบแดง: holder = "player:<id>" หรือ "official:<id>" ของทีมฝั่งที่กด
export async function recordLiveCard(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(formData.get("id"));
    const side = String(formData.get("side")) === "away" ? "away" : "home";
    const cardType = String(formData.get("cardType")) === "RED" ? "RED" : "YELLOW";
    const holder = String(formData.get("holder") ?? "");
    const match = await liveMatchTeams(matchId);
    const teamId = side === "home" ? match.homeTeamId : match.awayTeamId;

    let data: { holderName: string; holderNumber: number | null; holderRole: string };
    if (holder.startsWith("player:")) {
      const p = await prisma.g15Player.findUnique({ where: { id: Number(holder.slice(7)) } });
      if (!p || p.teamId !== teamId) throw new Error("กรุณาเลือกผู้เล่นของทีมนี้");
      data = { holderName: playerName(p), holderNumber: p.jerseyNumber, holderRole: "PLAYER" };
    } else if (holder.startsWith("official:")) {
      const o = await prisma.g15Official.findUnique({ where: { id: Number(holder.slice(9)) } });
      if (!o || o.teamId !== teamId) throw new Error("กรุณาเลือกเจ้าหน้าที่ของทีมนี้");
      data = { holderName: playerName(o), holderNumber: null, holderRole: "OFFICIAL" };
    } else {
      throw new Error("กรุณาเลือกคนที่ได้รับใบ");
    }

    await prisma.g15Card.create({
      data: { matchId, teamId, cardType, ...minuteFields(formData), reason: str(formData, "reason"), ...data },
    });
    revalidateG15(undefined, matchId);
  });
}

// เปลี่ยนตัว: pairs = JSON [{ side, outId, inId }] หลายคู่ได้ทั้งสองทีม (นาทีเดียวกัน) — หรือคู่เดียวแบบเดิม (side/outId/inId)
export async function recordLiveSub(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(formData.get("id"));
    const match = await liveMatchTeams(matchId);
    let pairs: { side: string; outId: number; inId: number }[];
    if (formData.has("pairs")) {
      try {
        pairs = JSON.parse(String(formData.get("pairs")));
      } catch {
        throw new Error("ข้อมูลการเปลี่ยนตัวไม่ถูกต้อง");
      }
    } else {
      pairs = [{ side: String(formData.get("side")), outId: int(formData, "outId") ?? 0, inId: int(formData, "inId") ?? 0 }];
    }
    if (!Array.isArray(pairs) || pairs.length === 0) throw new Error("กรุณาเลือกทั้งคนออกและคนเข้า");

    const ids = pairs.flatMap((p) => [Number(p.outId), Number(p.inId)]);
    const players = await prisma.g15Player.findMany({ where: { id: { in: ids } } });
    const byId = new Map(players.map((p) => [p.id, p]));
    const minute = minuteFields(formData);
    const data = pairs.map((pr) => {
      const teamId = pr.side === "away" ? match.awayTeamId : match.homeTeamId;
      const out = byId.get(Number(pr.outId));
      const inn = byId.get(Number(pr.inId));
      if (!out || !inn) throw new Error("กรุณาเลือกทั้งคนออกและคนเข้า");
      if (out.teamId !== teamId || inn.teamId !== teamId || out.id === inn.id) throw new Error("ผู้เล่นที่เลือกไม่ถูกต้อง");
      return {
        matchId,
        teamId,
        ...minute,
        playerOutName: playerName(out),
        playerOutNumber: out.jerseyNumber,
        playerInName: playerName(inn),
        playerInNumber: inn.jerseyNumber,
      };
    });
    await prisma.g15Substitution.createMany({ data });
    revalidateG15(undefined, matchId);
  });
}

// ผู้เล่นยอดเยี่ยมประจำนัด (Player of the Match) — playerId ว่าง = ล้างค่า; ต้องเป็นนักกีฬาของสองทีมในนัดนี้เท่านั้น
export async function setPlayerOfMatch(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(formData.get("id"));
    const playerId = int(formData, "playerId");
    const match = await prisma.g15Match.findUnique({
      where: { id: matchId },
      select: { homeTeamId: true, awayTeamId: true, playerOfMatchId: true },
    });
    if (!match) throw new Error("ไม่พบนัดการแข่งขัน");
    if (playerId) {
      const player = await prisma.g15Player.findUnique({ where: { id: playerId }, select: { teamId: true } });
      if (!player || (player.teamId !== match.homeTeamId && player.teamId !== match.awayTeamId)) {
        throw new Error("นักกีฬาที่เลือกไม่ได้อยู่ในสองทีมของนัดนี้");
      }
    }
    await prisma.g15Match.update({ where: { id: matchId }, data: { playerOfMatchId: playerId ?? null } });
    revalidateG15(undefined, matchId);
    for (const pid of [playerId, match.playerOfMatchId]) {
      if (pid) revalidatePath(`/g15-womens-series/players/${pid}`);
    }
  });
}

// ===== แก้ไข / ลบ เหตุการณ์ในเกม (รายการเหตุการณ์ในหน้าจัดการแมท) =====

async function eventMatch(matchId: number) {
  const match = await prisma.g15Match.findUnique({
    where: { id: matchId },
    select: { homeTeamId: true, awayTeamId: true, homeScore: true, awayScore: true },
  });
  if (!match) throw new Error("ไม่พบนัดการแข่งขัน");
  return match;
}

// แก้ประตู — ทีมที่ได้ประตูคงเดิม (สกอร์ไม่เปลี่ยน) แก้ได้: ผู้ทำประตู / OG / แอสซิสต์ / นาที
export async function updateLiveGoal(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(formData.get("id"));
    const eventId = Number(formData.get("eventId"));
    const goal = await prisma.g15Goal.findUnique({ where: { id: eventId } });
    if (!goal || goal.matchId !== matchId) throw new Error("ไม่พบประตูนี้");
    const match = await eventMatch(matchId);
    const opponentId = goal.teamId === match.homeTeamId ? match.awayTeamId : match.homeTeamId;
    const ownGoal = String(formData.get("ownGoal")) === "1";

    const scorerId = int(formData, "scorerId");
    const scorer = scorerId ? await prisma.g15Player.findUnique({ where: { id: scorerId } }) : null;
    if (scorer && scorer.teamId !== (ownGoal ? opponentId : goal.teamId)) {
      throw new Error(ownGoal ? "ประตูตัวเองต้องเลือกผู้เล่นของทีมตรงข้าม" : "ผู้ทำประตูต้องเป็นผู้เล่นของทีมนี้");
    }
    const assistId = ownGoal ? null : int(formData, "assistId");
    const assist = assistId ? await prisma.g15Player.findUnique({ where: { id: assistId } }) : null;
    if (assist && (assist.teamId !== goal.teamId || assist.id === scorer?.id)) throw new Error("ผู้จ่ายบอลไม่ถูกต้อง");

    await prisma.g15Goal.update({
      where: { id: eventId },
      data: {
        playerId: scorer?.id ?? null,
        playerName: scorer ? playerName(scorer) : "ไม่ระบุผู้ทำประตู",
        jerseyNumber: scorer?.jerseyNumber ?? null,
        isOwnGoal: ownGoal,
        assistPlayerId: assist?.id ?? null,
        assistName: assist ? playerName(assist) : null,
        ...minuteFields(formData),
      },
    });
    revalidateG15(undefined, matchId);
  });
}

export async function updateLiveCard(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(formData.get("id"));
    const eventId = Number(formData.get("eventId"));
    const card = await prisma.g15Card.findUnique({ where: { id: eventId } });
    if (!card || card.matchId !== matchId) throw new Error("ไม่พบใบนี้");
    const cardType = String(formData.get("cardType")) === "RED" ? "RED" : "YELLOW";
    const holder = String(formData.get("holder") ?? "");
    let data: { holderName: string; holderNumber: number | null; holderRole: string } | null = null;
    if (holder.startsWith("player:")) {
      const p = await prisma.g15Player.findUnique({ where: { id: Number(holder.slice(7)) } });
      if (!p || p.teamId !== card.teamId) throw new Error("กรุณาเลือกผู้เล่นของทีมนี้");
      data = { holderName: playerName(p), holderNumber: p.jerseyNumber, holderRole: "PLAYER" };
    } else if (holder.startsWith("official:")) {
      const o = await prisma.g15Official.findUnique({ where: { id: Number(holder.slice(9)) } });
      if (!o || o.teamId !== card.teamId) throw new Error("กรุณาเลือกเจ้าหน้าที่ของทีมนี้");
      data = { holderName: playerName(o), holderNumber: null, holderRole: "OFFICIAL" };
    }
    // ไม่ได้เลือกใหม่ (ชื่อเดิมไม่อยู่ในทะเบียน) = คงผู้รับใบเดิม
    await prisma.g15Card.update({
      where: { id: eventId },
      data: { cardType, reason: str(formData, "reason"), ...minuteFields(formData), ...(data ?? {}) },
    });
    revalidateG15(undefined, matchId);
  });
}

export async function updateLiveSub(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(formData.get("id"));
    const eventId = Number(formData.get("eventId"));
    const sub = await prisma.g15Substitution.findUnique({ where: { id: eventId } });
    if (!sub || sub.matchId !== matchId) throw new Error("ไม่พบการเปลี่ยนตัวนี้");
    const [out, inn] = await Promise.all([
      int(formData, "outId") ? prisma.g15Player.findUnique({ where: { id: int(formData, "outId")! } }) : null,
      int(formData, "inId") ? prisma.g15Player.findUnique({ where: { id: int(formData, "inId")! } }) : null,
    ]);
    if ((out && out.teamId !== sub.teamId) || (inn && inn.teamId !== sub.teamId) || (out && inn && out.id === inn.id)) {
      throw new Error("ผู้เล่นที่เลือกไม่ถูกต้อง");
    }
    await prisma.g15Substitution.update({
      where: { id: eventId },
      data: {
        ...minuteFields(formData),
        ...(out ? { playerOutName: playerName(out), playerOutNumber: out.jerseyNumber } : {}),
        ...(inn ? { playerInName: playerName(inn), playerInNumber: inn.jerseyNumber } : {}),
      },
    });
    revalidateG15(undefined, matchId);
  });
}

// ลบเหตุการณ์ — ลบประตูจะลดสกอร์ทีมนั้นลง 1 ด้วย ถ้าสกอร์ตรงกับจำนวนประตูที่บันทึก
export async function deleteLiveEvent(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const matchId = Number(formData.get("id"));
    const eventId = Number(formData.get("eventId"));
    const kind = String(formData.get("kind"));
    if (kind === "goal") {
      const goal = await prisma.g15Goal.findUnique({ where: { id: eventId } });
      if (!goal || goal.matchId !== matchId) throw new Error("ไม่พบประตูนี้");
      const match = await eventMatch(matchId);
      const key = goal.teamId === match.homeTeamId ? "homeScore" : "awayScore";
      // ลดสกอร์เฉพาะตอนจำนวนประตูที่บันทึกตรงกับสกอร์ (ถ้าสกอร์กรอกไว้มากกว่า แปลว่าแค่ลบชื่อผู้ทำประตูที่ผิด)
      const recorded = await prisma.g15Goal.count({ where: { matchId, teamId: goal.teamId } });
      const lower = recorded === (match[key] ?? 0);
      await prisma.$transaction([
        prisma.g15Goal.delete({ where: { id: eventId } }),
        ...(lower ? [prisma.g15Match.update({ where: { id: matchId }, data: { [key]: Math.max(0, (match[key] ?? 0) - 1) } })] : []),
      ]);
    } else if (kind === "card") {
      await prisma.g15Card.deleteMany({ where: { id: eventId, matchId } });
    } else if (kind === "sub") {
      await prisma.g15Substitution.deleteMany({ where: { id: eventId, matchId } });
    } else {
      throw new Error("ไม่รู้จักประเภทเหตุการณ์");
    }
    revalidateG15(undefined, matchId);
  });
}

// ===== แกลเลอรี (อัลบั้มลิงก์) =====
// หัวข้อ + ลิงก์ (Google Drive ฯลฯ) — id ว่าง = เพิ่มใหม่, มี id = แก้ไข
function cleanUrl(raw: string) {
  const v = raw.trim();
  if (!v) throw new Error("กรุณาใส่ลิงก์อัลบั้ม");
  const withProto = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withProto);
    if (!u.hostname.includes(".")) throw new Error();
    return u.toString();
  } catch {
    throw new Error("ลิงก์ไม่ถูกต้อง");
  }
}

export async function saveGalleryLink(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = int(formData, "id");
    const title = String(formData.get("title") ?? "").trim();
    if (!title) throw new Error("กรุณาใส่ชื่อหัวข้อ");
    const url = cleanUrl(String(formData.get("url") ?? ""));
    const matchId = int(formData, "matchId");
    let stage = String(formData.get("stage") ?? "NATIONAL") === "REGIONAL" ? "REGIONAL" : "NATIONAL";
    if (matchId) {
      const match = await prisma.g15Match.findUnique({ where: { id: matchId }, select: { stage: true } });
      if (!match) throw new Error("ไม่พบนัดการแข่งขัน");
      stage = match.stage;
    }
    // รูปปก: ไฟล์ใหม่ = อัปโหลดแทน, removeCover = เอาออก, ไม่ส่งอะไร = คงเดิม
    const coverFile = formData.get("cover");
    const newCover = coverFile instanceof File && coverFile.size > 0 ? await saveUploadedPhoto(coverFile) : null;
    const removeCover = String(formData.get("removeCover") ?? "") === "1";
    const data = {
      title,
      url,
      stage,
      matchId: matchId ?? null,
      ...(newCover ? { coverUrl: newCover } : removeCover ? { coverUrl: null } : {}),
    };
    const prev = id ? await prisma.g15GalleryLink.findUnique({ where: { id }, select: { matchId: true } }) : null;
    if (id) await prisma.g15GalleryLink.update({ where: { id }, data });
    else await prisma.g15GalleryLink.create({ data });
    updateTag("g15");
    revalidatePath("/g15-womens-series/gallery");
    for (const m of [matchId, prev?.matchId]) if (m) revalidatePath(`/g15-womens-series/matches/${m}`);
  });
}

export async function deleteGalleryLink(formData: FormData): Promise<ActionResult> {
  await requireAdminOrStaff();
  return attempt(async () => {
    const id = Number(formData.get("id"));
    const link = await prisma.g15GalleryLink.findUnique({ where: { id }, select: { matchId: true } });
    if (!link) throw new Error("ไม่พบอัลบั้มนี้");
    await prisma.g15GalleryLink.delete({ where: { id } });
    updateTag("g15");
    revalidatePath("/g15-womens-series/gallery");
    if (link.matchId) revalidatePath(`/g15-womens-series/matches/${link.matchId}`);
  });
}
