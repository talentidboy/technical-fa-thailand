import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPlayerUser } from "@/lib/talent-id/data";
import { talentIdBg } from "@/lib/section-images";
import { GENDERS, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventCard } from "@/components/talent-id/EventCard";
import { Empty, SectionHead, T, tf } from "@/components/talent-id/TidUi";

export const dynamic = "force-dynamic";

// หน้าแรก Talent ID (สาธารณะ): แนะนำสั้นๆ · อีเวนต์ที่เปิดรับสมัคร · ประกาศรายชื่อ · วิธีสมัคร — หน้าเดียว อ่านง่าย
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
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      <section className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <p className="text-sm font-semibold text-[#8a6200]">ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย</p>
          <h1 className={`${tf} mt-1 text-3xl font-bold leading-tight sm:text-4xl`}>Talent ID คัดเลือกนักฟุตบอลเยาวชน</h1>
          <p className="mt-3 leading-relaxed text-[#4b535c]">สมัครบัญชีครั้งเดียว ได้ Player ID ใช้สมัครทุกอีเวนต์ รับคำเชิญเข้าแคมป์ และดูทีม เบอร์เสื้อ ได้ในหน้าของฉัน</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {loggedIn ? (
              <Link href="/talent-id/me" className={`${T.btn} min-h-11 px-5`}>
                ไปหน้าของฉัน <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link href="/talent-id/register" className={`${T.btn} min-h-11 px-5`}>
                  สมัครบัญชีนักกีฬา <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/talent-id/login" className={`${T.btnDark} min-h-11 px-5`}>
                  เข้าสู่ระบบ
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="relative hidden aspect-4/3 overflow-hidden rounded-2xl md:block">
          <Image src={talentIdBg} alt="นักฟุตบอลเยาวชนในวันคัดเลือก Talent ID" fill priority placeholder="blur" sizes="20rem" className="object-cover" />
        </div>
      </section>

      <section id="events" className="scroll-mt-20">
        <SectionHead title="อีเวนต์ที่เปิดรับสมัคร" />
        {open.length ? (
          <div className="space-y-3">
            {open.map((e) => (
              <EventCard
                key={e.id}
                ev={e}
                footer={
                  <Link href={`/talent-id/events/${e.code}`} className={`${T.btn} w-full sm:w-auto`}>
                    ดูรายละเอียด / สมัคร
                  </Link>
                }
              />
            ))}
          </div>
        ) : (
          <Empty>ขณะนี้ยังไม่มีอีเวนต์เปิดรับสมัคร — สมัครบัญชีไว้ก่อน แล้วกลับมาสมัครเมื่อเปิดรับ</Empty>
        )}
      </section>

      {announced.length > 0 && (
        <section>
          <SectionHead title="ประกาศรายชื่อผู้มีสิทธิ์" />
          <ul className={`${T.card} divide-y divide-[#eef0f2] overflow-hidden`}>
            {announced.map((e) => (
              <li key={e.id}>
                <Link href={`/talent-id/events/${e.code}#list`} className="flex items-center gap-4 px-4 py-3.5 hover:bg-[#fffbea] sm:px-5">
                  <span className={`${tf} w-14 flex-none text-lg font-bold text-[#8a6200]`}>{e.ageGroup}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{e.name}</span>
                    <span className="block text-xs text-[#5b6470]">
                      {GENDERS[e.gender as "M" | "F"]} · {thDate(e.eventDate)} · {sessionLabel(e.session)}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 flex-none text-[#9aa1a9]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <SectionHead title="สมัครอย่างไร" />
        <ol className="grid gap-3 sm:grid-cols-4">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="rounded-2xl bg-[#f6f7f8] p-4">
              <span className={`${tf} grid h-8 w-8 place-items-center rounded-full bg-[#23272b] text-sm font-bold text-[#f2c62e]`}>{i + 1}</span>
              <p className="mt-2 font-semibold">{t}</p>
              <p className="text-sm text-[#5b6470]">{d}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
