// ข้อมูลที่หน้าจอใช้ (จัดรูปวันที่/สถานะบนเซิร์ฟเวอร์ ฝั่งเบราว์เซอร์จึงแสดงตรงกันเสมอ)
import { FINISHED, LIVE, statusTh, thDay, thTime } from "./thai";
import { buildSheet, buildStats, buildTimeline, scorersOf } from "./transform";
import type { MatchDetailData, MatchRow } from "./types";

export type CardTeam = { name: string; logo: string | null; goals: number | null; winner: boolean; penalty: number | null };
export type MatchCardData = {
  id: number;
  category: MatchRow["category"];
  league: string;
  round: string;
  date: string;
  time: string;
  status: string; // รหัสจาก API
  statusText: string;
  upcoming: boolean;
  home: CardTeam;
  away: CardTeam;
  aggregate: string | null;
};

export function toCard(r: MatchRow, now = new Date()): MatchCardData {
  // อัปเดตวันละครั้ง: เลยเวลาแข่งเกิน 3 ชั่วโมงแต่ข้อมูลยังเป็น "ยังไม่แข่ง/กำลังแข่ง" → แสดง "รอผล" ไม่โชว์สกอร์ค้างครึ่งทาง
  const age = now.getTime() - new Date(r.matchDate).getTime();
  const waiting = ["NS", "TBD", ...LIVE].includes(r.statusShort) && age > 3 * 3600_000;
  // นัดเลื่อนที่วันเดิมผ่านไปแล้ว ไม่ค้างอยู่ใน "โปรแกรมถัดไป"
  const upcoming = !waiting && (["NS", "TBD"].includes(r.statusShort) || (r.statusShort === "PST" && age < 0));
  const done = FINISHED.includes(r.statusShort);
  return {
    id: r.fixtureId,
    category: r.category,
    league: r.leagueName,
    round: r.roundName,
    date: thDay(r.matchDate),
    time: thTime(r.matchDate),
    status: waiting ? "รอผล" : r.statusShort,
    statusText: waiting ? "รอผลการแข่งขัน" : statusTh(r.statusShort),
    upcoming,
    home: { name: r.homeTeamName, logo: r.homeTeamLogo, goals: waiting ? null : r.homeGoals, winner: done && r.homeWinner === true, penalty: r.homePenalty },
    away: { name: r.awayTeamName, logo: r.awayTeamLogo, goals: waiting ? null : r.awayGoals, winner: done && r.awayWinner === true, penalty: r.awayPenalty },
    aggregate: r.aggregateScore,
  };
}

export function toDetail(r: MatchRow, d: Partial<MatchDetailData>) {
  const lineups = d.lineups?.lineups ?? [];
  const players = d.lineups?.players ?? [];
  const timeline = buildTimeline(r, d.timeline ?? [], lineups);
  return {
    card: toCard(r),
    venue: [r.venueName, r.venueCity].filter(Boolean).join(", ") || null,
    referee: r.referee,
    timeline,
    scorers: { home: scorersOf(timeline, "home"), away: scorersOf(timeline, "away") },
    sheets: { home: buildSheet(r.homeTeamId, lineups, players), away: buildSheet(r.awayTeamId, lineups, players) },
    stats: buildStats(r, d.statistics ?? []),
  };
}
export type MatchDetailView = ReturnType<typeof toDetail>;
