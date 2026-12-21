// อ่านข้อมูลสำหรับหน้า /thailand-national-football-team/match-center (ฝั่งเซิร์ฟเวอร์เท่านั้น — หน้าจอ import จาก ./view)
// ข้อมูลเปลี่ยนวันละครั้ง จึงเก็บผลไว้ใช้ซ้ำ และล้างทันทีเมื่อ sync เสร็จ (revalidateTag ใน /api/cron/sync-matches)
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Category, MatchDetailData, MatchRow } from "./types";

export const MATCH_CENTER_TAG = "match-center";

function cached<T>(key: string[], read: () => Promise<T>) {
  // ชุดทดสอบเขียนข้อมูลตรงลงฐานข้อมูล — ไม่เก็บผลซ้ำ
  return process.env.TEST_DB_SCHEMA ? read() : unstable_cache(read, [MATCH_CENTER_TAG, ...key], { tags: [MATCH_CENTER_TAG], revalidate: 3600 })();
}

// ยังไม่ได้รัน migration (ตารางไม่มี) = แสดงหน้าว่าง · ข้อผิดพลาดอื่นปล่อยให้ขึ้นตามปกติ
const tableMissing = (err: unknown) => (err as { code?: string }).code === "P2021";

const toRow = <T extends { fixtureId: bigint; matchDate: Date; category: string; updatedAt: Date }>({ fixtureId, matchDate, category, updatedAt, ...rest }: T) => ({
  ...rest,
  fixtureId: Number(fixtureId),
  matchDate: matchDate.toISOString(),
  category: category as Category,
  updatedAt: updatedAt.toISOString(),
});

export async function getMatches(): Promise<(MatchRow & { updatedAt: string })[]> {
  try {
    return await cached(["list"], async () => {
      const rows = await prisma.nationalMatch.findMany({
        omit: { timeline: true, lineups: true, statistics: true },
        orderBy: { matchDate: "desc" },
        take: 80,
      });
      return rows.map(toRow);
    });
  } catch (err) {
    if (tableMissing(err)) return [];
    throw err;
  }
}

export async function getMatch(id: number): Promise<{ row: MatchRow; detail: Partial<MatchDetailData> } | null> {
  try {
    return await cached(["match", String(id)], async () => {
      const found = await prisma.nationalMatch.findUnique({ where: { fixtureId: BigInt(id) } });
      if (!found) return null;
      const { timeline, lineups, statistics, ...rest } = found;
      return { row: toRow(rest), detail: { timeline, lineups, statistics } as unknown as Partial<MatchDetailData> };
    });
  } catch (err) {
    if (tableMissing(err)) return null;
    throw err;
  }
}
