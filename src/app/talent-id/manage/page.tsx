import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, CalendarRange, ClipboardCheck, ClipboardList, Hourglass, LayoutGrid, Megaphone, Plus, ScanLine, Star, Tent, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { talentIdBg, g15Bg } from "@/lib/section-images";
import { EVENT_FLOW, GENDERS, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { CountUp } from "@/components/talent-id/TidMotion";
import { Empty, EventStatusPill, Stat, T, goldText, outline, tf } from "@/components/talent-id/TidUi";
import fx from "@/components/talent-id/tid.module.css";

// ภาพรวม (Command Centre): ตัวเลขของฐานข้อมูลที่เลือก (ชาย/หญิง) · ขั้นตอนการทำงาน · อีเวนต์ที่กำลังดำเนินการ
const FLOW = [
  { icon: Megaphone, label: "เปิดรับสมัคร" },
  { icon: ClipboardList, label: "ตรวจรายชื่อ" },
  { icon: BadgeCheck, label: "ประกาศผู้มีสิทธิ์" },
  { icon: LayoutGrid, label: "จัดทีม · พิมพ์" },
  { icon: ScanLine, label: "ลงทะเบียนหน้างาน" },
  { icon: Star, label: "ประเมิน Scout" },
  { icon: Tent, label: "เรียกเข้าแคมป์" },
];

export default async function TalentDashboard() {
  const gender = await adminGender();
  const [players, openEvents, applied, waiting, events] = await Promise.all([
    prisma.talentPlayer.count({ where: { gender } }),
    prisma.talentEvent.count({ where: { gender, status: "OPEN" } }),
    prisma.talentEntry.count({ where: { status: "APPLIED", event: { gender, status: { in: ["OPEN", "CLOSED"] } } } }),
    prisma.talentEntry.count({ where: { status: "SELECTED", event: { gender, status: { not: "DONE" } } } }),
    prisma.talentEvent.findMany({
      where: { gender, status: { not: "DONE" } },
      orderBy: [{ eventDate: "asc" }, { id: "desc" }],
      take: 8,
      include: { _count: { select: { entries: true } } },
    }),
  ]);
  const today = new Date().toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      {/* ===== หัวหน้า ===== */}
      <section className={`${fx.rise} relative isolate mb-6 overflow-hidden rounded-[1.75rem] border border-white/[0.08] px-6 py-8 sm:px-10 sm:py-10`}>
        <Image src={gender === "F" ? g15Bg : talentIdBg} alt="" fill priority placeholder="blur" sizes="(min-width:1024px) 1100px, 100vw" className="-z-20 object-cover object-[60%_35%]" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-[#08090a] via-[#08090a]/90 to-[#08090a]/40" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(115deg,transparent_0_22px,rgb(255_255_255/0.025)_22px_23px)]" />
        <p aria-hidden className={`${tf} ${outline} pointer-events-none absolute -bottom-8 right-2 -z-10 select-none text-[9rem] font-bold leading-none sm:text-[12rem]`}>{gender === "F" ? "WOMEN" : "MEN"}</p>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className={`${tf} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>COMMAND CENTRE</span>
              <span className="text-xs text-[#a9b1b4]">{today}</span>
            </p>
            <h1 className={`${tf} mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-5xl`}>
              ภาพรวมการดำเนินงาน <span className={goldText}>{GENDERS[gender]}</span>
            </h1>
            <p className="mt-2 text-[#a9b1b4]">ทุกขั้นตอนของการคัดเลือก จัดการได้จากที่เดียว</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/talent-id/manage/events/new" className={`${T.btn} min-h-12 px-5`}>
              <Plus className="h-4 w-4" /> สร้างอีเวนต์
            </Link>
            <Link href="/talent-id/manage/players/new" className={`${T.btn2} min-h-12 px-5`}>
              <Users className="h-4 w-4" /> เพิ่มนักกีฬา
            </Link>
          </div>
        </div>
      </section>

      {/* ===== ตัวเลข ===== */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat accent icon={Users} label="นักกีฬาในฐานข้อมูล" value={<CountUp to={players} />} note="Player ID ทั้งหมด" href="/talent-id/manage/players" />
        <Stat icon={CalendarRange} label="อีเวนต์ที่เปิดรับสมัคร" value={<CountUp to={openEvents} />} note="ทุกประเภทกิจกรรม" href="/talent-id/manage/events?status=OPEN" />
        <Stat icon={ClipboardCheck} label="ผู้สมัครรอตรวจรายชื่อ" value={<CountUp to={applied} />} note="สถานะ สมัครแล้ว" />
        <Stat icon={Hourglass} label="รอนักกีฬายืนยันสิทธิ์" value={<CountUp to={waiting} />} note="ได้สิทธิ์ / ได้รับคำเชิญ" />
      </div>

      {/* ===== ขั้นตอนการทำงาน ===== */}
      <section className={`${T.card} mt-5 p-5 sm:p-6`}>
        <div className="flex items-center justify-between">
          <h2 className={`${tf} text-xs font-bold tracking-[0.24em] text-[#f2c62e]`}>WORKFLOW</h2>
          <span className="text-xs text-[#8f989c]">7 ขั้นตอน ต่อหนึ่งอีเวนต์</span>
        </div>
        <ol className="relative mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-7">
          <span aria-hidden className="absolute left-[7%] right-[7%] top-6 hidden h-px bg-linear-to-r from-[#f2c62e]/60 via-[#f2c62e]/25 to-[#f2c62e]/60 lg:block" />
          {FLOW.map((f, i) => (
            <li key={f.label} className="relative text-center">
              <span className="relative mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-[#f2c62e]/35 bg-[#0d0f10] text-[#f2c62e] shadow-[0_0_0_5px_#131617]">
                <f.icon className="h-5 w-5" />
              </span>
              <span className={`${tf} mt-2 block text-[11px] font-bold text-white/30`}>{String(i + 1).padStart(2, "0")}</span>
              <span className="block text-[13px] font-semibold">{f.label}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ===== อีเวนต์ที่กำลังดำเนินการ ===== */}
      <section className="mt-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className={`${tf} text-xl font-bold`}>อีเวนต์ที่กำลังดำเนินการ</h2>
          <Link href="/talent-id/manage/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#f2c62e] hover:underline">
            ดูอีเวนต์ทั้งหมด <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {events.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {events.map((e) => {
              const step = EVENT_FLOW.indexOf(e.status as (typeof EVENT_FLOW)[number]);
              return (
                <li key={e.id}>
                  <Link href={`/talent-id/manage/events/${e.id}`} className={`${T.card} group flex items-center gap-5 overflow-hidden p-5 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-[#f2c62e]/40`}>
                    <span className={`${tf} ${goldText} w-20 flex-none text-4xl font-bold leading-none`}>{e.ageGroup}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-3">
                        <span className="truncate font-bold transition-colors group-hover:text-[#f2c62e]">{e.name}</span>
                        <EventStatusPill status={e.status} />
                      </span>
                      <span className="mt-1 block truncate text-xs text-[#8f989c]">
                        {kindLabel(e.kind)} · {thDate(e.eventDate)} · {sessionLabel(e.session)} · {e._count.entries} รายชื่อ
                      </span>
                      <span className="mt-3 flex gap-1" aria-label={`ขั้นที่ ${step + 1} จาก ${EVENT_FLOW.length}`}>
                        {EVENT_FLOW.map((s, i) => (
                          <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-[#f2c62e]" : "bg-white/[0.08]"}`} />
                        ))}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>ยังไม่มีอีเวนต์ของฐานข้อมูล{GENDERS[gender]} — กด &quot;สร้างอีเวนต์&quot; เพื่อเริ่ม</Empty>
        )}
      </section>
    </>
  );
}
