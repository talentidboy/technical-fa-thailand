import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { MATCH_CENTER_TAG } from "@/lib/match-center";
import { prismaStore } from "@/lib/match-center/store";
import { createApi, syncMatches } from "@/lib/match-center/sync";

// ดึงผล/โปรแกรมทีมชาติจาก API-Football วันละครั้ง (Vercel Cron 20:00 UTC = 03:00 น. เวลาไทย — vercel.json)
// เรียกเองได้: GET พร้อม header "Authorization: Bearer <CRON_SECRET>"
// API_FOOTBALL_SEASON (ไม่บังคับ): ใช้ตอนคีย์ฟรีที่เรียกฤดูกาลปัจจุบันไม่ได้ เช่น 2024 เพื่อทดสอบด้วยข้อมูลเก่า
export const maxDuration = 60;

function authorized(request: NextRequest, secret: string) {
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new NextResponse("CRON_SECRET is not configured", { status: 503 });
  if (!authorized(request, secret)) return new NextResponse("Unauthorized", { status: 401 });
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) return new NextResponse("API_FOOTBALL_KEY is not configured", { status: 503 });

  let result;
  try {
    result = await syncMatches({ api: createApi(key), store: prismaStore, season: process.env.API_FOOTBALL_SEASON || undefined });
  } catch (err) {
    if ((err as { code?: string }).code !== "P2021") throw err;
    return new NextResponse("ยังไม่มีตาราง national_matches — รัน npm run db:migrate ก่อน", { status: 503 });
  }
  revalidateTag(MATCH_CENTER_TAG, { expire: 0 });
  if (result.errors.length) console.error("[sync-matches]", result.errors.join(" | "));
  // ดึงรายการไม่ได้เลย → 502 ให้เห็นว่าล้มเหลวใน Vercel Logs
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
