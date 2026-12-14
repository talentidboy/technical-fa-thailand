import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlayerUser } from "@/lib/talent-id/data";
import { talentIdBg } from "@/lib/section-images";
import { GENDERS, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventCard } from "@/components/talent-id/EventCard";
import { Card, Empty, PageHead, T, tf } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// หน้าแรก Talent ID (สาธารณะ): แนะนำสั้นๆ · อีเวนต์ที่เปิดรับสมัคร · ประกาศรายชื่อ · วิธีสมัคร
const STEPS = [
  ["สมัครบัญชีนักกีฬา", "ได้ Player ID ประจำตัว"],
  ["สมัครอีเวนต์", "เลือกรุ่นที่ตรงกับปีเกิด"],
  ["รอประกาศ แล้วกดยืนยัน", "ดูทีม เบอร์ เลข 3 หลัก"],
  ["วันงานแสดง QR", "เจ้าหน้าที่สแกนลงทะเบียน"],
];

export default async function TalentHome() {
  const [me, open, announced] = await Promise.all([
    getPlayerUser(),
    prisma.talentEvent.findMany({ where: { status: "OPEN", regMode: "APPLY" }, orderBy: [{ eventDate: "asc" }, { id: "asc" }] }),
    prisma.talentEvent.findMany({ where: { status: "ANNOUNCED" }, orderBy: { eventDate: "asc" }, take: 10 }),
  ]);
  const loggedIn = !!me?.player;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <section className="grid items-center gap-8 pb-4 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div>
          <h1 className="text-[clamp(28px,3.6vw,42px)] font-bold leading-[1.15]">Talent ID คัดเลือกนักฟุตบอลเยาวชน</h1>
          <p className="mt-3 max-w-xl leading-relaxed text-tid-text-2">สมัครบัญชีครั้งเดียว ได้ Player ID ใช้สมัครทุกอีเวนต์ รับคำเชิญเข้าแคมป์ และดูทีม เบอร์เสื้อ ได้ในหน้าของฉัน</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {loggedIn ? (
              <Link href="/talent-id/me" className={`${T.btn} min-h-11 px-5`}>
                ไปหน้าของฉัน <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/talent-id/register" className={`${T.btn} min-h-11 px-5`}>
                  สมัครบัญชีนักกีฬา <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/talent-id/login" className={`${T.btn2} min-h-11 px-5`}>
                  เข้าสู่ระบบ
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="relative hidden aspect-4/3 overflow-hidden rounded-xl md:block">
          <Image src={talentIdBg} alt="นักฟุตบอลเยาวชนในวันคัดเลือก Talent ID" fill priority placeholder="blur" sizes="26rem" className="object-cover" />
        </div>
      </section>

      <Card title="อีเวนต์ที่เปิดรับสมัคร" id="events" className="scroll-mt-20">
        {open.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
          <Empty>ขณะนี้ยังไม่มีอีเวนต์เปิดรับสมัคร — สมัครบัญชีไว้ก่อน แล้วกลับมาสมัครเมื่อเปิดรับ</Empty>
        )}
      </Card>

      {announced.length > 0 && (
        <Card title="ประกาศรายชื่อผู้มีสิทธิ์">
          <ul>
            {announced.map((e) => (
              <li key={e.id} className="border-b border-tid-line-soft last:border-0">
                <Link href={`/talent-id/events/${e.code}#list`} className="group flex items-center gap-4 py-3">
                  <span className={`${tf} w-14 flex-none text-lg font-bold text-tid-gold-ink`}>{e.ageGroup}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate group-hover:text-tid-gold-ink">{e.name}</b>
                    <span className="block text-sm text-tid-muted">
                      {GENDERS[e.gender as "M" | "F"]} · {thDate(e.eventDate)} · {sessionLabel(e.session)}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 flex-none text-tid-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <section className="pt-4">
        <PageHead title="สมัครอย่างไร" />
        <ol className="grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="border-t border-tid-line pt-4">
              <span className={`${tf} text-lg font-bold text-tid-gold-ink`}>{i + 1}</span>
              <p className="mt-1 font-semibold">{t}</p>
              <p className="mt-0.5 text-sm text-tid-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
