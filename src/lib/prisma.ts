import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// TEST_DB_SCHEMA ใช้เฉพาะตอนรันชุดทดสอบ (npm run test:e2e) — ชี้ไปที่ schema ทดสอบที่แยกจากข้อมูลจริง
// บนเว็บจริงไม่ได้ตั้งค่านี้ จึงใช้ schema ปกติเสมอ
// max: จำนวนการเชื่อมต่อต่อเครื่อง — Vercel ขยายหลายเครื่องพร้อมกันตอนคนเข้าเยอะ ถ้าแต่ละเครื่องเปิดได้ 10 (ค่าเริ่มต้น)
// จะแย่งช่องของตัวกลาง Supabase (pooler) จนเต็มเร็ว → ตั้งไว้ 5 · idle 10 วินาทีแล้วคืนช่อง
const testSchema = process.env.TEST_DB_SCHEMA;

// ชุดทดสอบ: ตัวเลือก schema ของ adapter มีผลเฉพาะคำสั่งของ Prisma — คำสั่ง SQL ที่เขียนเอง ($queryRaw ในรายงานโค้ช)
// ยังอ่านตารางจริง (เคยเห็นแดชบอร์ดตอนทดสอบขึ้น 8,118 คนจากข้อมูลจริง) → ใช้การเชื่อมต่อแบบ session (DIRECT_URL)
// แล้วตั้ง search_path ทุกครั้งที่เปิดการเชื่อมต่อใหม่ ให้ทุกคำสั่งอยู่ใน schema ทดสอบ
function testPool(schema: string) {
  // TEST_DB_POOL: ลดจำนวนช่องเมื่อรันชุดทดสอบ 2 ชุดพร้อมกัน (ช่องแบบ session ของ Supabase มีรวม 15 · เว็บ 1 ตัวเปิด pool ได้ 2 ชุด)
  const pool = new Pool({ connectionString: process.env.DIRECT_URL, max: Number(process.env.TEST_DB_POOL) || 5, idleTimeoutMillis: 10_000 });
  pool.on("connect", (client) => {
    client.query(`set search_path to "${schema}"`).catch((err) => console.error("[prisma] ตั้ง search_path ไม่สำเร็จ", err));
  });
  return pool;
}

const adapter = testSchema
  ? new PrismaPg(testPool(testSchema), { schema: testSchema })
  : new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10_000 });

// คำสั่งที่ช้าเกิน SLOW_QUERY_MS → เขียน log "[db-slow]" (ดูได้ที่ Vercel → Logs) · บันทึกเฉพาะรูปคำสั่ง ไม่บันทึกค่าที่ส่งไป (กันข้อมูลส่วนตัวหลุดลง log)
const SLOW_QUERY_MS = 200;

function createClient() {
  const client = new PrismaClient({ adapter, log: [{ emit: "event", level: "query" }] });
  client.$on("query", (e) => {
    if (e.duration >= SLOW_QUERY_MS) console.warn(`[db-slow] ${Math.round(e.duration)}ms ${e.query.replace(/\s+/g, " ").slice(0, 400)}`);
  });
  return client;
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
