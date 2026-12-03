import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlayerUser } from "@/lib/talent-id/data";
import { EventCard } from "@/components/talent-id/EventCard";
import { Empty, T, tf } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// หน้าแรก Talent ID (สาธารณะ): อีเวนต์ที่เปิดรับสมัคร · ประกาศรายชื่อผู้มีสิทธิ์ · ขั้นตอน · สมัครบัญชีนักกีฬา
const STEPS = [
  ["สมัครบัญชีนักกีฬา", "ผู้ปกครองสมัครให้ได้ ได้ Player ID ถาวรทันที"],
  ["สมัครอีเวนต์", "เลือกรุ่นอายุที่ตรงกับปีเกิด"],
  ["รอประกาศผู้มีสิทธิ์", "ได้สิทธิ์แล้วกดยืนยันการเข้าร่วม"],
  ["รับทีม · เบอร์ · ตำแหน่ง", "ดูได้ในหน้าของฉันก่อนวันงาน"],
  ["แสดง QR วันงาน", "เจ้าหน้าที่สแกนลงทะเบียน"],
];

export default async function TalentHome() {
  const [me, open, announced] = await Promise.all([
    getPlayerUser(),
    prisma.talentEvent.findMany({ where: { status: "OPEN", regMode: "APPLY" }, orderBy: [{ eventDate: "asc" }, { id: "asc" }] }),
    prisma.talentEvent.findMany({ where: { status: { in: ["ANNOUNCED"] } }, orderBy: { eventDate: "asc" }, take: 12 }),
  ]);
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-[#343a3e]">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_78%_30%,rgb(242_198_46/0.16),transparent_40%),linear-gradient(115deg,#1a1b16,#0d0f10_60%)]" />
        <span aria-hidden className={`${tf} pointer-events-none absolute -bottom-16 right-0 -z-10 select-none text-[16rem] font-bold leading-none text-white/[0.03] sm:text-[22rem]`}>
          TID
        </span>
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className={`${tf} text-xs font-bold tracking-[0.25em] text-[#f2c62e]`}>FA THAILAND · TALENT IDENTIFICATION</p>
          <h1 className={`${tf} mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-6xl`}>เส้นทางนักฟุตบอลเยาวชน สู่ทีมชาติไทย</h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-[#c2c7c8]">สมัครคัดเลือก Talent ID ทุกรุ่นอายุ รับคำเชิญเข้าแคมป์ และมีแฟ้มนักกีฬาพร้อม Player ID ของตัวเองตลอดเส้นทาง</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {me ? (
              <Link href="/talent-id/me" className={`${T.btn} min-h-12 px-6`}>
                ไปหน้าของฉัน <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/talent-id/register" className={`${T.btn} min-h-12 px-6`}>
                  สมัครบัญชีนักกีฬา <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/talent-id/login" className={`${T.btn2} min-h-12 px-6`}>
                  เข้าสู่ระบบ
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6">
        <section id="events" className="scroll-mt-20">
          <h2 className={`${tf} text-2xl font-bold`}>อีเวนต์ที่เปิดรับสมัคร</h2>
          {open.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {open.map((e) => (
                <EventCard
                  key={e.id}
                  ev={e}
                  footer={
                    <Link href={`/talent-id/events/${e.code}`} className={`${T.btn} w-full`}>
                      ดูรายละเอียด / สมัคร
                    </Link>
                  }
                />
              ))}
            </div>
          ) : (
            <div className="mt-5">
              <Empty>ขณะนี้ยังไม่มีอีเวนต์เปิดรับสมัคร — ติดตามประกาศจากสมาคมฯ</Empty>
            </div>
          )}
        </section>

        {announced.length > 0 && (
          <section>
            <h2 className={`${tf} text-2xl font-bold`}>ประกาศรายชื่อผู้มีสิทธิ์</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {announced.map((e) => (
                <EventCard
                  key={e.id}
                  ev={e}
                  footer={
                    <Link href={`/talent-id/events/${e.code}#list`} className={`${T.btnGhost} w-full`}>
                      ดูรายชื่อ
                    </Link>
                  }
                />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className={`${tf} text-2xl font-bold`}>ขั้นตอน</h2>
          <ol className="mt-5 grid gap-3 sm:grid-cols-5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className={`${T.card} p-4`}>
                <span className={`${tf} text-3xl font-bold text-[#f2c62e]`}>{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-2 font-semibold">{t}</p>
                <p className={`mt-1 text-xs ${T.muted}`}>{d}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
