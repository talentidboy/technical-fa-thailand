import { prisma } from "@/lib/prisma";
import { VITAL_DEVICES, VITAL_METRICS, VITAL_RATINGS, vitalPath, type VitalSample } from "@/lib/web-vitals";

// รับค่าความเร็วจากผู้ใช้จริง (components/WebVitals.tsx) — ไม่บันทึก IP / user agent / ผู้ใช้
// รับเฉพาะรูปแบบที่ถูกต้อง (ชื่อค่า/ระดับ/อุปกรณ์ที่รู้จัก · ตัวเลขในช่วงที่เป็นไปได้) ครั้งละไม่เกิน 20 ค่า
const MAX_VALUE: Record<string, number> = { LCP: 120_000, INP: 60_000, FCP: 120_000, TTFB: 120_000, CLS: 50 };

function valid(x: unknown): VitalSample | null {
  if (!x || typeof x !== "object") return null;
  const v = x as Record<string, unknown>;
  if (typeof v.path !== "string" || !v.path.startsWith("/")) return null;
  if (!(VITAL_METRICS as readonly unknown[]).includes(v.metric)) return null;
  if (!(VITAL_RATINGS as readonly unknown[]).includes(v.rating)) return null;
  if (!(VITAL_DEVICES as readonly unknown[]).includes(v.device)) return null;
  if (typeof v.value !== "number" || !Number.isFinite(v.value) || v.value < 0 || v.value > MAX_VALUE[v.metric as string]) return null;
  return { path: vitalPath(v.path), metric: v.metric, value: v.value, rating: v.rating, device: v.device } as VitalSample;
}

export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > 8_000) return new Response(null, { status: 413 });
  let list: unknown;
  try {
    list = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const rows = (Array.isArray(list) ? list.slice(0, 20) : []).map(valid).filter((r): r is VitalSample => r !== null);
  if (rows.length) await prisma.webVital.createMany({ data: rows }).catch((err) => console.error("[web-vitals] บันทึกไม่สำเร็จ", err));
  return new Response(null, { status: 204 });
}
