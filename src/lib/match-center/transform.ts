// แปลงข้อมูล API-Football → แถวในฐานข้อมูล และ → ข้อมูลที่หน้าจอใช้ (ฟังก์ชันล้วน ไม่แตะฐานข้อมูล/เครือข่าย)
import { FINISHED, LIVE, baseRound, countryTh, leagueTh, legOf, roundTh } from "./thai";
import type { ApiEvent, ApiFixture, ApiLineup, ApiPlayerStat, ApiTeamPlayers, ApiTeamStats, Category, MatchRow } from "./types";

export function toRow(f: ApiFixture, category: Category, isDetailSynced = false): MatchRow {
  const raw = f.league.round ?? "";
  return {
    fixtureId: f.fixture.id,
    category,
    leagueName: leagueTh(f.league.name),
    roundName: roundTh(raw),
    matchDate: new Date(f.fixture.date).toISOString(),
    statusShort: f.fixture.status.short,
    homeTeamName: countryTh(f.teams.home.name),
    homeTeamLogo: f.teams.home.logo,
    homeGoals: f.goals.home,
    homeWinner: f.teams.home.winner,
    awayTeamName: countryTh(f.teams.away.name),
    awayTeamLogo: f.teams.away.logo,
    awayGoals: f.goals.away,
    awayWinner: f.teams.away.winner,
    aggregateScore: null,
    homeTeamId: f.teams.home.id,
    awayTeamId: f.teams.away.id,
    leagueId: f.league.id,
    season: f.league.season,
    roundRaw: raw,
    venueName: f.fixture.venue?.name ?? null,
    venueCity: f.fixture.venue?.city ?? null,
    referee: f.fixture.referee,
    homePenalty: f.score?.penalty?.home ?? null,
    awayPenalty: f.score?.penalty?.away ?? null,
    isDetailSynced,
  };
}

// รอบที่เล่นแบบเหย้า-เยือนสองนัดได้ (รอบแบ่งกลุ่มที่เจอกันสองครั้งไม่นับ)
const KNOCKOUT = /(semi|quarter)[- ]?finals?|^final$|round of \d+|8th finals|play[- ]?offs?|knockout|^(1st|preliminary) round$/i;

// หาคู่เหย้า-เยือน (รายการ+ฤดูกาล+รอบเดียวกัน สองทีมเดียวกันสลับบ้าน) → ใส่ "รอบที่ n จาก 2" และคะแนนรวมในนัดที่สอง
export function applyTies(rows: MatchRow[]): MatchRow[] {
  const out = rows.map((r) => ({ ...r, roundName: roundTh(r.roundRaw), aggregateScore: null as string | null }));
  const ties = new Map<string, MatchRow[]>();
  for (const r of out) {
    if (!legOf(r.roundRaw) && !KNOCKOUT.test(baseRound(r.roundRaw))) continue;
    const pair = [r.homeTeamId, r.awayTeamId].sort((a, b) => a - b).join("-");
    const key = `${r.category}|${r.leagueId}|${r.season}|${baseRound(r.roundRaw).toLowerCase()}|${pair}`;
    ties.set(key, [...(ties.get(key) ?? []), r]);
  }
  for (const legs of ties.values()) {
    if (legs.length !== 2) continue;
    const [first, second] = [...legs].sort((a, b) => a.matchDate.localeCompare(b.matchDate));
    if (second.homeTeamId !== first.awayTeamId) continue;
    first.roundName = roundTh(first.roundRaw, 1);
    second.roundName = roundTh(second.roundRaw, 2);
    const started = FINISHED.includes(second.statusShort) || LIVE.includes(second.statusShort);
    if (started && first.homeGoals != null && first.awayGoals != null && second.homeGoals != null && second.awayGoals != null) {
      second.aggregateScore = `${second.homeGoals + first.awayGoals} - ${second.awayGoals + first.homeGoals}`;
    }
  }
  return out;
}

export type Side = "home" | "away";
type Match = Pick<MatchRow, "homeTeamId" | "homeGoals" | "awayGoals">;

export type TimelineItem = {
  minute: string;
  side: Side;
  kind: "goal" | "penalty" | "own" | "missed" | "yellow" | "red" | "yellowred" | "sub" | "var";
  player: string;
  other: string | null; // ผู้จ่ายบอล · หรือคนที่ถูกเปลี่ยนออก
  shootout: boolean;
};

function kindOf(e: ApiEvent): TimelineItem["kind"] | null {
  const type = e.type.toLowerCase();
  const detail = e.detail.toLowerCase();
  if (type === "goal") return detail.includes("missed") ? "missed" : detail.includes("own") ? "own" : detail.includes("penalty") ? "penalty" : "goal";
  if (type === "card") return detail.includes("second yellow") ? "yellowred" : detail.includes("red") ? "red" : "yellow";
  if (type === "subst") return "sub";
  return type === "var" ? "var" : null;
}

const VAR: Record<string, string> = { "goal cancelled": "VAR: ยกเลิกประตู", "penalty confirmed": "VAR: ยืนยันจุดโทษ", "penalty cancelled": "VAR: ยกเลิกจุดโทษ", "card upgrade": "VAR: เปลี่ยนเป็นใบแดง" };

// API บางรายการส่งชื่อเพี้ยน เช่น "0          Nguyễn Hai Long"
const cleanName = (name: string | null | undefined) => name?.replace(/^\d+\s+/, "").replace(/\s+/g, " ").trim() || null;

export function buildTimeline(match: Match, events: ApiEvent[], lineups: ApiLineup[]): TimelineItem[] {
  const shootout = (e: ApiEvent) => /shootout/i.test(e.comments ?? "");
  const sorted = [...events].sort((a, b) => Number(shootout(a)) - Number(shootout(b)) || a.time.elapsed - b.time.elapsed || (a.time.extra ?? 0) - (b.time.extra ?? 0));
  const sideOf = (e: ApiEvent): Side => (e.team.id === match.homeTeamId ? "home" : "away");

  // เข้าประตูตัวเอง: API อาจใส่ทีมที่ได้ประตู หรือทีมของคนยิง — เลือกแบบที่รวมประตูแล้วตรงกับสกอร์จริง
  const scored = sorted.filter((e) => !shootout(e) && ["goal", "penalty", "own"].includes(kindOf(e) ?? ""));
  const count = (side: Side, own: boolean) => scored.filter((e) => (kindOf(e) === "own") === own && sideOf(e) === side).length;
  const fits = (h: number, a: number) => h === match.homeGoals && a === match.awayGoals;
  const flipOwn =
    !fits(count("home", false) + count("home", true), count("away", false) + count("away", true)) &&
    fits(count("home", false) + count("away", true), count("away", false) + count("home", true));

  // เปลี่ยนตัว: ดูจากรายชื่อว่าใครอยู่ในสนาม คนนั้นคือคนออก (ไม่มีรายชื่อ = player ออก, assist เข้า)
  const onPitch = new Set(lineups.flatMap((l) => l.startXI.map((p) => p.player.id)).filter((id): id is number => id != null));

  return sorted.flatMap((e) => {
    const kind = kindOf(e);
    if (!kind) return [];
    let side = sideOf(e);
    if (kind === "own" && flipOwn) side = side === "home" ? "away" : "home";
    let player = cleanName(e.player.name) ?? "ไม่ระบุชื่อ";
    let other = cleanName(e.assist.name);
    if (kind === "sub") {
      const assistWasOn = e.assist.id != null && onPitch.has(e.assist.id);
      const [off, on] = assistWasOn ? [e.assist, e.player] : [e.player, e.assist];
      if (off.id != null) onPitch.delete(off.id);
      if (on.id != null) onPitch.add(on.id);
      player = cleanName(on.name) ?? "ไม่ระบุชื่อ";
      other = cleanName(off.name);
    }
    if (kind === "var") other = VAR[e.detail.toLowerCase()] ?? "ตรวจสอบ VAR";
    const minute = `${e.time.elapsed}${e.time.extra ? `+${e.time.extra}` : ""}'`;
    return [{ minute, side, kind, player, other, shootout: shootout(e) }];
  });
}

export type Scorer = { player: string; marks: string[] };

// กล่องผู้ทำประตูใต้สกอร์: รวมนาทีของคนเดียวกัน แยกฝั่ง (ไม่นับดวลจุดโทษ)
export function scorersOf(timeline: TimelineItem[], side: Side): Scorer[] {
  const map = new Map<string, string[]>();
  for (const t of timeline) {
    if (t.side !== side || t.shootout || !["goal", "penalty", "own"].includes(t.kind)) continue;
    const mark = `${t.minute}${t.kind === "own" ? " (OG)" : t.kind === "penalty" ? " (จุดโทษ)" : ""}`;
    map.set(t.player, [...(map.get(t.player) ?? []), mark]);
  }
  return [...map].map(([player, marks]) => ({ player, marks }));
}

export type StatRow = { label: string; home: string; away: string; better: Side | null };

const STATS: { type: string; label: string; lowerIsBetter?: boolean; percent?: boolean }[] = [
  { type: "Total Shots", label: "ยิงลูก" },
  { type: "Shots on Goal", label: "ยิงเข้ากรอบ" },
  { type: "Ball Possession", label: "การครองบอล", percent: true },
  { type: "Fouls", label: "ฟาวล์", lowerIsBetter: true },
  { type: "Corner Kicks", label: "เตะมุม" },
  { type: "Offsides", label: "ล้ำหน้า", lowerIsBetter: true },
];

export function buildStats(match: Match, statistics: ApiTeamStats[]): StatRow[] {
  const of = (home: boolean) => statistics.find((s) => (s.team.id === match.homeTeamId) === home)?.statistics ?? [];
  const [homeStats, awayStats] = [of(true), of(false)];
  return STATS.flatMap(({ type, label, lowerIsBetter, percent }) => {
    const h = homeStats.find((s) => s.type === type)?.value ?? null;
    const a = awayStats.find((s) => s.type === type)?.value ?? null;
    if (h == null && a == null) return [];
    const num = (v: number | string | null) => (v == null ? 0 : parseFloat(String(v)) || 0); // API ส่ง null แทนศูนย์
    const [x, y] = [num(h), num(a)];
    const better: Side | null = x === y ? null : x > y !== !!lowerIsBetter ? "home" : "away";
    const text = (v: number) => (percent ? `${v}%` : String(v));
    return [{ label, home: text(x), away: text(y), better }];
  });
}

export type SheetPlayer = { id: number | null; name: string; number: number | null; position: string; stats: [string, string][] };
export type TeamSheet = { formation: string | null; coach: string | null; starters: SheetPlayer[]; substitutes: SheetPlayer[] };

const POSITION: Record<string, string> = { G: "ผู้รักษาประตู", D: "กองหลัง", M: "กองกลาง", F: "กองหน้า" };

function playerStats(s: ApiPlayerStat | undefined, keeper: boolean): [string, string][] {
  if (!s?.games?.minutes) return [];
  const pair = (a?: number | null, b?: number | null) => (a == null && b == null ? null : `${a ?? 0} / ${b ?? 0}`);
  const list: [string, string | number | null | undefined][] = [
    ["นาทีที่ลงเล่น", s.games.minutes],
    ["เรตติ้ง", s.games.rating],
    ["ประตู", s.goals?.total ?? 0],
    ["แอสซิสต์", s.goals?.assists ?? 0],
    ["เซฟ", keeper ? (s.goals?.saves ?? 0) : null],
    ["เสียประตู", keeper ? (s.goals?.conceded ?? 0) : null],
    ["ยิง / เข้ากรอบ", pair(s.shots?.total, s.shots?.on)],
    ["ผ่านบอล", s.passes?.total],
    ["คีย์พาส", s.passes?.key],
    ["แท็กเกิล", s.tackles?.total],
    ["ตัดบอล", s.tackles?.interceptions],
    ["ดวลชนะ / ดวลทั้งหมด", pair(s.duels?.won, s.duels?.total)],
    ["เลี้ยงผ่าน / พยายาม", pair(s.dribbles?.success, s.dribbles?.attempts)],
    ["ทำฟาวล์ / ถูกฟาวล์", pair(s.fouls?.committed, s.fouls?.drawn)],
    ["ใบเหลือง / ใบแดง", pair(s.cards?.yellow, s.cards?.red)],
  ];
  return list.flatMap(([k, v]) => (v == null || v === "" ? [] : [[k, String(v)] as [string, string]]));
}

export function buildSheet(teamId: number, lineups: ApiLineup[], players: ApiTeamPlayers[]): TeamSheet | null {
  const lineup = lineups.find((l) => l.team.id === teamId);
  if (!lineup || !lineup.startXI.length) return null;
  const stats = new Map(players.find((p) => p.team.id === teamId)?.players.map((p) => [p.player.id, p.statistics[0]]) ?? []);
  const map = ({ player: p }: ApiLineup["startXI"][number]): SheetPlayer => ({
    id: p.id,
    name: cleanName(p.name) ?? "ไม่ระบุชื่อ",
    number: p.number,
    position: POSITION[p.pos ?? ""] ?? "",
    stats: playerStats(p.id == null ? undefined : stats.get(p.id), p.pos === "G"),
  });
  return { formation: lineup.formation, coach: lineup.coach?.name ?? null, starters: lineup.startXI.map(map), substitutes: lineup.substitutes.map(map) };
}
