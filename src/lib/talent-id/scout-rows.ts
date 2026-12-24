import { prisma } from "@/lib/prisma";
import type { ScoutRow } from "@/components/talent-id/ScoutBoard";
import { ON_LIST, bibText, fullName } from "./constants";
import { averageGrade } from "./data";
import { readSheet } from "./scout-sheet";

// รายชื่อสำหรับกระดานประเมิน + ใบของผู้ใช้คนนี้ · everyone = แนบสรุปของสเกาต์ทุกคน (เฉพาะเจ้าหน้าที่ — สเกาต์เห็นเฉพาะใบของตัวเอง)
export async function scoutRows(eventId: number, scoutId: number, everyone: boolean): Promise<ScoutRow[]> {
  const entries = await prisma.talentEntry.findMany({
    where: { eventId, status: { in: ON_LIST } },
    include: { player: { omit: { extra: true } }, evaluations: everyone ? true : { where: { scoutId } } },
    orderBy: [{ team: "asc" }, { shirtNo: "asc" }, { id: "asc" }],
  });
  return entries.map((e) => ({
    entryId: e.id,
    bib: e.bib ? bibText(e.bib) : null,
    shirtNo: e.shirtNo,
    team: e.team,
    name: fullName(e.player),
    code: e.player.code,
    position: e.dayPosition ?? e.player.position,
    birthYear: e.player.birthYear,
    club: e.player.club,
    school: e.player.school,
    heightCm: e.player.heightCm,
    foot: e.player.foot,
    photo: e.player.photoUrl,
    checkedIn: !!e.checkedInAt,
    sheet: readSheet(e.evaluations.find((x) => x.scoutId === scoutId)),
    ...(everyone ? { all: { scouts: e.evaluations.length, avg: averageGrade(e.evaluations.map((x) => x.grade)) } } : {}),
  }));
}
