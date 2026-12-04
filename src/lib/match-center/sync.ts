// ดึงข้อมูลจาก API-Football → บันทึก (รับตัวเรียก API และตัวเก็บข้อมูลเข้ามา จึงทดสอบได้โดยไม่ต้องมีคีย์/ฐานข้อมูล)
import { FINISHED } from "./thai";
import { applyTies, toRow } from "./transform";
import type { ApiFixture, Category, MatchDetailData, MatchRow } from "./types";

// รหัสทีมของ API-Football (ตรวจซ้ำทุกครั้งว่าชื่อทีมที่ได้กลับมาคือ Thailand)
export const THAI_TEAMS: { category: Category; id: number }[] = [
  { category: "men", id: 1564 },
  { category: "women", id: 1735 },
];
// ดึงรายละเอียดไม่เกินกี่นัดต่อรอบ — 4 (รายการ) + 6 = 10 ครั้ง ไม่เกินลิมิตต่อนาทีของแพ็กเกจฟรี; นัดที่เหลือเก็บต่อวันถัดไป
export const DETAIL_LIMIT = 6;

export class ApiError extends Error {
  // fatal = คีย์ผิด/โควตาหมด เรียกต่อไปก็ล้มเหมือนกัน
  constructor(message: string, public fatal: boolean) {
    super(message);
  }
}

export type Api = (path: string) => Promise<{ response: ApiFixture[]; remaining: number | null }>;

export function createApi(key: string, fetcher: typeof fetch = fetch): Api {
  return async (path) => {
    const res = await fetcher(`https://v3.football.api-sports.io${path}`, { headers: { "x-apisports-key": key }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new ApiError(`HTTP ${res.status}`, [401, 403, 429].includes(res.status));
    const body = await res.json();
    // API ตอบ 200 แม้มีข้อผิดพลาด: errors เป็น [] เมื่อปกติ หรือเป็นอ็อบเจกต์ เช่น { plan: "..." }
    const errors = Object.entries((body.errors ?? {}) as Record<string, unknown>);
    if (errors.length) throw new ApiError(errors.map(([k, v]) => `${k}: ${v}`).join(" · "), errors.some(([k]) => /token|requests|ratelimit/i.test(k)));
    const remaining = res.headers.get("x-ratelimit-requests-remaining");
    return { response: body.response ?? [], remaining: remaining == null ? null : Number(remaining) };
  };
}

export type Store = {
  load: () => Promise<MatchRow[]>;
  save: (rows: MatchRow[]) => Promise<void>; // ไม่แตะคอลัมน์รายละเอียด
  saveDetail: (fixtureId: number, detail: MatchDetailData, synced: boolean) => Promise<void>;
};

export type SyncResult = { ok: boolean; requests: number; remaining: number | null; saved: number; details: number; pendingDetails: number; errors: string[] };

export async function syncMatches({ api, store, season, now = new Date(), detailLimit = DETAIL_LIMIT }: { api: Api; store: Store; season?: string; now?: Date; detailLimit?: number }): Promise<SyncResult> {
  // อ่านฐานข้อมูลก่อน — ถ้ายังไม่ได้สร้างตารางจะหยุดตรงนี้ ไม่เสียโควตา API
  const stored = new Map((await store.load()).map((r) => [r.fixtureId, r]));
  const result: SyncResult = { ok: true, requests: 0, remaining: null, saved: 0, details: 0, pendingDetails: 0, errors: [] };
  let stop = false;
  let listed = 0;

  const call = async (path: string) => {
    if (stop || (result.remaining !== null && result.remaining <= 0)) return null;
    result.requests++;
    try {
      const { response, remaining } = await api(path);
      result.remaining = remaining;
      return response;
    } catch (err) {
      result.errors.push(`${path} → ${err instanceof Error ? err.message : String(err)}`);
      if (err instanceof ApiError && err.fatal) stop = true;
      return null;
    }
  };

  const fetched = new Map<number, MatchRow>();
  for (const team of THAI_TEAMS) {
    const queries = season ? [`/fixtures?team=${team.id}&season=${encodeURIComponent(season)}`] : [`/fixtures?team=${team.id}&last=10`, `/fixtures?team=${team.id}&next=5`];
    for (const path of queries) {
      let list = await call(path);
      if (!list) continue;
      listed++;
      if (season) {
        // โหมดทดสอบ (แพ็กเกจฟรี): ดึงทั้งฤดูกาลแล้วคัด 10 นัดล่าสุดที่จบ + 5 นัดถัดไปเอง
        const byDate = [...list].sort((a, b) => a.fixture.date.localeCompare(b.fixture.date));
        const done = byDate.filter((f) => FINISHED.includes(f.fixture.status.short));
        list = [...done.slice(-10), ...byDate.filter((f) => !FINISHED.includes(f.fixture.status.short) && new Date(f.fixture.date) >= now).slice(0, 5)];
      }
      for (const f of list) {
        const side = [f.teams.home, f.teams.away].find((t) => t.id === team.id);
        if (!side || !/thailand/i.test(side.name)) {
          result.errors.push(`ทีมรหัส ${team.id} ไม่ใช่ทีมชาติไทย (ได้ "${side?.name ?? "ไม่พบ"}") — ตรวจรหัสทีม`);
          break;
        }
        fetched.set(f.fixture.id, toRow(f, team.category, stored.get(f.fixture.id)?.isDetailSynced ?? false));
      }
    }
  }

  // คำนวณคู่เหย้า-เยือนจากทั้งของใหม่และของเดิม (อีกนัดอาจหลุดช่วง 10 นัดล่าสุดไปแล้ว)
  const all = applyTies([...new Map([...stored, ...fetched]).values()]);
  const changed = all.filter((r) => {
    const before = stored.get(r.fixtureId);
    return fetched.has(r.fixtureId) || !before || before.roundName !== r.roundName || before.aggregateScore !== r.aggregateScore;
  });
  if (changed.length) await store.save(changed);
  result.saved = changed.length;

  const pending = all.filter((r) => FINISHED.includes(r.statusShort) && !r.isDetailSynced).sort((a, b) => b.matchDate.localeCompare(a.matchDate));
  for (const row of pending.slice(0, detailLimit)) {
    const list = await call(`/fixtures?id=${row.fixtureId}`);
    const f = list?.[0];
    if (!f) continue;
    const detail: MatchDetailData = { timeline: f.events ?? [], lineups: { lineups: f.lineups ?? [], players: f.players ?? [] }, statistics: f.statistics ?? [] };
    const complete = detail.timeline.length > 0 && (detail.lineups.lineups.length > 0 || detail.statistics.length > 0);
    // นัดเพิ่งจบที่ข้อมูลยังมาไม่ครบ → ลองใหม่วันถัดไป · เกิน 3 วันแล้วถือว่า API ไม่มีให้ ไม่เสียโควตาซ้ำ
    const old = now.getTime() - new Date(row.matchDate).getTime() > 3 * 86_400_000;
    await store.saveDetail(row.fixtureId, detail, complete || old);
    result.details++;
  }
  result.pendingDetails = pending.length - result.details;
  result.ok = listed > 0;
  return result;
}
