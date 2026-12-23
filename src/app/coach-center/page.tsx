import { can } from "@/lib/auth/permissions";
import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { publicDb } from "@/lib/cached-db";
import { coachCentreBg } from "@/lib/section-images";
import { LIVE_APPLICATION_STATUSES } from "@/lib/course/workflow";
import { coreProgramSteps, specialistPrograms } from "@/lib/coach/program";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { CoachCentreLogo } from "@/components/brand/SectionLogos";
import { CoachHeader } from "@/components/coach/CoachHeader";
import { OpenLevelFromHash } from "@/components/course/OpenLevelFromHash";
import { display, levelTone } from "@/components/coach/CoachUi";
import { CountUp } from "@/components/play-and-learn/CountUp";
import { ArrowDown, ArrowRight, ChevronDown, LogIn, Search, Settings, UserRound } from "lucide-react";
import hero from "./hero.module.css";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "ศูนย์อบรมผู้ฝึกสอนฟุตบอล",
  description:
    "สมัครอบรมผู้ฝึกสอนฟุตบอลหลักสูตร AFC 5 ระดับ G · C · B · A · PRO และหลักสูตรผู้รักษาประตู / ฟิตเนส — ดูรุ่นที่เปิดรับสมัคร ชั่วโมงเรียน รายวิชา และตรวจสอบใบอนุญาตผู้ฝึกสอน ของสมาคมกีฬาฟุตบอลแห่งประเทศไทย",
  path: "/coach-center",
});

const h = display.className;
const TZ = { timeZone: "Asia/Bangkok" } as const;
const NAVY = "#031a2c";
const WRAP = "mx-auto max-w-6xl px-5 sm:px-8";

function formatDate(date: Date | null) {
  if (!date) return null;
  return date.toLocaleDateString("th-TH", { ...TZ, year: "numeric", month: "short", day: "numeric" });
}

const STEPS = [
  { title: "สมัครออนไลน์", text: "เลือกรุ่นที่เปิดรับแล้วกรอกใบสมัคร ระบบสร้างบัญชีผู้ฝึกสอนให้พร้อมกัน ไม่ต้องมีบัญชีมาก่อน" },
  { title: "เข้ารับการอบรม", text: "เจ้าหน้าที่ตรวจคุณสมบัติและอนุมัติ ติดตามสถานะใบสมัครได้ในหน้าของคุณ" },
  { title: "รับใบอนุญาต", text: "ผ่านการอบรมแล้วดาวน์โหลด Diploma และ Licence ได้เอง ใกล้หมดอายุก็ยื่นต่ออายุออนไลน์ได้" },
];

// ศูนย์อบรมผู้ฝึกสอน — หน้าเดียวของงานอบรมผู้ฝึกสอน: ส่วนบน (หัวข้อ ภาพ บันไดใบอนุญาต ค้นใบอนุญาต) → รุ่นที่เปิดรับสมัคร → หลักสูตร → ขั้นตอนการสมัคร
// พื้นสว่าง เส้นคั่นแทนการ์ด ภาพสีเต็มไม่มีตัวหนังสือทับ · การเคลื่อนไหวอยู่ที่ส่วนบนเท่านั้น (hero.module.css) ไม่มีแสงเรือง
// ดูได้โดยไม่ต้องล็อกอิน · แอดมิน/เจ้าหน้าที่มีปุ่ม "จัดการข้อมูล" เข้าหลังบ้าน
export default async function CoachCenterPage() {
  const currentUser = await getCurrentUser();
  const isCoach = currentUser?.role === "COACH";
  const canManage = can(currentUser, "coach");

  const [openSessions, coachCount, licenseCount] = await Promise.all([
    prisma.courseSession.findMany({
      where: { status: "OPEN" },
      include: {
        course: { select: { title: true, courseType: true, licenseType: true } },
        _count: { select: { applications: { where: { status: { in: LIVE_APPLICATION_STATUSES } } } } },
      },
      orderBy: [{ applicationDeadline: "asc" }, { startDate: "asc" }],
    }),
    // ตัวเลขสถิติ (ผู้ฝึกสอน/ใบอนุญาต) เก็บผลไว้ 60 วินาที · รุ่นที่เปิดรับและจำนวนผู้สมัครยังอ่านสดทุกครั้ง
    publicDb.coach.count({ where: { licenseRecords: { some: {} } } }),
    publicDb.licenseRecord.count(),
  ]);
  const now = new Date();
  const hasOpen = openSessions.length > 0;

  const stats = [
    { value: coachCount.toLocaleString("en-US"), label: "ผู้ฝึกสอนที่มีใบอนุญาต" },
    { value: licenseCount.toLocaleString("en-US"), label: "ใบอนุญาตที่ออกแล้ว" },
  ];

  // ปุ่มหลัก/รองตามสถานะผู้ชม — ใช้ทั้งส่วนบนและท้ายหน้า
  const primary = hasOpen
    ? { href: "#open", label: `ดูรุ่นที่เปิดรับสมัคร (${openSessions.length})` }
    : currentUser
      ? { href: "#courses", label: "ดูหลักสูตรทุกระดับ" }
      : { href: "/register", label: "สมัครบัญชีผู้ฝึกสอน" };
  const secondary = isCoach
    ? { href: "/me", label: "ไปหน้าของฉัน" }
    : currentUser
      ? null
      : { href: "/coach-center/login", label: "มีบัญชีแล้ว เข้าสู่ระบบ" };

  const headerBtn = "inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#e3bb63] px-3 text-sm font-semibold text-[#031a2c] hover:bg-[#ecc97b] sm:px-4";

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-slate-900">
      <OpenLevelFromHash />
      <CoachHeader
        links={[
          { href: "#open", label: "รุ่นที่เปิดรับสมัคร" },
          { href: "#courses", label: "หลักสูตร" },
          { href: "#how", label: "ขั้นตอนการสมัคร" },
          { href: "/verify", label: "ตรวจสอบใบอนุญาต" },
        ]}
        cta={
          canManage ? (
            <Link href="/dashboard" className={headerBtn}>
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">จัดการข้อมูล</span>
            </Link>
          ) : isCoach ? (
            <Link href="/me" className={headerBtn}>
              <UserRound className="h-4 w-4" />
              <span className="hidden sm:inline">หน้าของฉัน</span>
            </Link>
          ) : (
            <Link href="/coach-center/login" className={`${headerBtn} hidden sm:inline-flex`}>
              <LogIn className="h-4 w-4" />
              เข้าสู่ระบบ
            </Link>
          )
        }
      />

      {/* ===== ส่วนบน: หัวข้อ + ภาพการอบรม (สีเต็ม ไม่มีอะไรทับ) → บันไดใบอนุญาต G → PRO → ตัวเลข + ค้นใบอนุญาต ===== */}
      <section className={hero.ease}>
        <div className={`${WRAP} grid gap-7 pt-5 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] lg:items-center lg:gap-14`}>
          <figure className={`${hero.photo} lg:order-last`}>
            <Image
              src={coachCentreBg}
              alt="วิทยากรอธิบายแผนการฝึกให้ผู้เข้าอบรมหลักสูตรผู้ฝึกสอนในสนามฝึก"
              priority
              placeholder="blur"
              sizes="(min-width: 1024px) 29rem, 100vw"
              className="aspect-3/2 w-full object-cover"
            />
          </figure>
          <div>
            <h1 className="text-5xl font-semibold leading-[1.04] sm:text-6xl lg:text-7xl" style={{ color: NAVY }}>
              <span className={hero.line}>
                <span style={{ animationDelay: "60ms" }}>ศูนย์อบรม</span>
              </span>
              <span className={hero.line}>
                <span style={{ animationDelay: "170ms" }}>ผู้ฝึกสอนฟุตบอล</span>
              </span>
            </h1>
            <p className={`${hero.fade} mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg`} style={{ animationDelay: "380ms" }}>
              อบรมและออกใบอนุญาตผู้ฝึกสอนตามหลักสูตรของสมาพันธ์ฟุตบอลเอเชีย (AFC) ตั้งแต่ระดับ G ถึง PRO รวมทั้งหลักสูตรผู้ฝึกสอนผู้รักษาประตูและผู้ฝึกสอนฟิตเนส
            </p>
            <div className={hero.fade} style={{ animationDelay: "480ms" }}>
              <Actions primary={primary} secondary={secondary} />
            </div>
          </div>
        </div>

        {/* บันไดใบอนุญาต: เต็มความกว้างจอ สูงขึ้นทีละขั้น · กดขั้นไหนก็เลื่อนไปเปิดรายละเอียดระดับนั้น */}
        <div className="mt-9 sm:mt-5">
          <div className={`${WRAP} ${hero.fade} mb-3 flex flex-wrap items-baseline justify-between gap-x-4 text-sm`} style={{ animationDelay: "560ms" }}>
            <p className="font-semibold text-slate-900">เส้นทางใบอนุญาตผู้ฝึกสอน 5 ระดับ</p>
            <p className="hidden text-slate-500 sm:block">กดที่ระดับเพื่อดูชั่วโมงเรียนและรายวิชา</p>
          </div>
          <ol className="flex items-end">
            {coreProgramSteps.map((s, i) => (
              <li key={s.level} className="min-w-0 flex-1">
                <a
                  href={`#level-${s.level}`}
                  aria-label={`${s.title} — ${s.totalHours} ชั่วโมง ${s.days} วัน`}
                  className={hero.step}
                  style={
                    {
                      background: levelTone(s.level).hex,
                      "--hs": `${4.75 + i * 1}rem`,
                      "--hl": `${7.5 + i * 1.3}rem`,
                      animationDelay: `${620 + i * 120}ms`,
                    } as React.CSSProperties
                  }
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className={`${h} ${hero.stepInner} text-3xl font-semibold leading-none sm:text-5xl`} style={{ animationDelay: `${780 + i * 120}ms` }}>
                      {s.level}
                    </span>
                    <ArrowDown className={`${hero.arrow} hidden h-5 w-5 flex-none sm:block`} aria-hidden />
                  </span>
                  <span className={`${hero.stepInner} block min-w-0 leading-tight`} style={{ animationDelay: `${860 + i * 120}ms` }}>
                    <span className="hidden truncate text-sm font-semibold lg:block">{s.title}</span>
                    <span className="block text-[11px] text-white/85 sm:text-xs">
                      {s.totalHours} ชม.<span className="hidden sm:inline"> · {s.days} วัน</span>
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>

        {/* ตัวเลขจริงจากระบบ (นับขึ้นตอนเลื่อนมาถึง) + ค้นใบอนุญาต */}
        <div className="border-b border-slate-200">
          <div className={`${WRAP} grid grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2.2fr)]`}>
            {stats.map((s, i) => (
              <div key={s.label} className={`flex flex-col-reverse py-5 sm:py-6 ${i > 0 ? "border-l border-slate-200 pl-5 sm:pl-8" : ""}`}>
                <p className="mt-1 text-xs leading-snug text-slate-500 sm:text-sm">{s.label}</p>
                <p className={`${h} text-3xl font-semibold sm:text-4xl`} style={{ color: NAVY }}>
                  <CountUp value={s.value} />
                </p>
              </div>
            ))}
            <form action="/verify" method="get" className="col-span-2 border-t border-slate-200 py-5 lg:col-span-1 lg:border-l lg:border-t-0 lg:py-6 lg:pl-8">
              <label htmlFor="verify-q" className="block text-sm font-semibold text-slate-900">
                ตรวจสอบใบอนุญาตผู้ฝึกสอน
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="verify-q"
                  name="q"
                  type="search"
                  required
                  maxLength={80}
                  placeholder="ชื่อ-นามสกุล, เลขที่ใบอนุญาต หรือ AFC ID"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[#d3dae4] bg-white px-3.5 text-[15px] text-adm-ink placeholder:text-[#8f9aab] focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15"
                />
                <button
                  type="submit"
                  className="inline-flex h-11 flex-none items-center gap-1.5 rounded-xl border border-adm-blue px-4 text-[15px] font-medium text-adm-blue transition-colors hover:bg-adm-blue hover:text-white"
                >
                  <Search className="h-4 w-4" />
                  ค้นหา
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* ===== รุ่นที่เปิดรับสมัคร: รายการแบบตารางเวลา ===== */}
      <section id="open" className="scroll-mt-16 bg-adm-bg py-16 sm:py-20">
        <div className={WRAP}>
          <Heading title="รุ่นที่เปิดรับสมัคร" sub="ยังไม่มีบัญชีก็สมัครได้ ระบบสร้างบัญชีให้พร้อมกับใบสมัคร" />

          {!hasOpen ? (
            <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl bg-white px-6 py-7 shadow-adm sm:flex-row sm:items-center">
              <div>
                <p className="text-lg font-semibold text-slate-900">ยังไม่มีรุ่นที่เปิดรับสมัครในขณะนี้</p>
                <p className="mt-1 text-sm text-slate-600">
                  {isCoach ? "เมื่อเปิดรุ่นใหม่ จะสมัครได้จากหน้าของคุณทันที" : "สร้างบัญชีไว้ก่อน เมื่อเปิดรุ่นใหม่จะสมัครได้ทันที"}
                </p>
              </div>
              {isCoach ? (
                <PrimaryLink href="/me" label="ไปหน้าของฉัน" />
              ) : !currentUser ? (
                <PrimaryLink href="/register" label="สมัครบัญชีผู้ฝึกสอน" />
              ) : null}
            </div>
          ) : (
            <ul className="mt-8 divide-y divide-adm-line overflow-hidden rounded-2xl bg-white shadow-adm">
              {openSessions.map((s) => {
                const isGeneral = s.course.courseType === "GENERAL";
                const color = isGeneral ? "#475569" : levelTone(s.course.licenseType).hex;
                const daysLeft = s.applicationDeadline ? Math.ceil((s.applicationDeadline.getTime() - now.getTime()) / 86_400_000) : null;
                const full = s.capacity != null && s._count.applications >= s.capacity;
                return (
                  <li key={s.id} className="grid gap-4 px-5 py-6 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-8 sm:px-7">
                    <div className="flex items-baseline gap-2 sm:block">
                      <p className="text-xs text-slate-500">เริ่มอบรม</p>
                      <p className="font-semibold text-slate-900 sm:mt-0.5 sm:text-lg">{formatDate(s.startDate) ?? "รอกำหนด"}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                        <span className={`${h} inline-flex h-6 min-w-6 items-center justify-center rounded-sm px-1 text-xs text-white`} style={{ background: color }}>
                          {isGeneral ? "GEN" : s.course.licenseType}
                        </span>
                        {isGeneral ? "อบรมทั่วไป" : `License ${s.course.licenseType}`}
                      </p>
                      <h3 className="mt-1.5 text-lg font-semibold leading-snug text-slate-900">
                        {s.course.title} <span className="font-normal text-slate-500">· {s.name}</span>
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {(s.startDate || s.endDate) && `${formatDate(s.startDate) ?? "?"} – ${formatDate(s.endDate) ?? "?"}`}
                        {s.venue && ` · ${s.venue}`}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {s.applicationDeadline ? `ปิดรับสมัคร ${formatDate(s.applicationDeadline)}` : "รับสมัครไม่กำหนดวันปิด"}
                        {daysLeft != null && daysLeft >= 0 && (
                          <span className={daysLeft <= 7 ? "font-semibold text-red-700" : ""}>{daysLeft === 0 ? " · ปิดวันนี้" : ` · อีก ${daysLeft} วัน`}</span>
                        )}
                        {s.capacity != null && ` · สมัครแล้ว ${s._count.applications}/${s.capacity} คน`}
                      </p>
                    </div>
                    <div>
                      {full ? (
                        <span className="inline-flex h-11 items-center rounded-xl bg-slate-100 px-5 text-sm font-semibold text-slate-500">เต็มแล้ว</span>
                      ) : (
                        <PrimaryLink href={`/apply/${s.id}`} label="สมัครรุ่นนี้" />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* ===== หลักสูตร: หลัก 5 ระดับ (กดแถวเพื่อดูรายวิชา) + เฉพาะทาง 2 สาย ===== */}
      <section id="courses" className="scroll-mt-16 py-16 sm:py-20">
        <div className={WRAP}>
          <Heading
            title="หลักสูตรอบรม"
            sub="หลักสูตรของสมาคมฯ ผ่านข้อกำหนดขั้นต่ำของ AFC Coaching Convention แบ่งเป็นหลักสูตรหลัก 5 ระดับ และหลักสูตรเฉพาะทางอีก 2 สาย"
          />

          <div className="mt-12 flex flex-wrap items-end justify-between gap-2 border-b-2 pb-3" style={{ borderColor: NAVY }}>
            <h3 className="text-xl font-semibold text-slate-900">หลักสูตรหลัก 5 ระดับ</h3>
            <p className="text-sm text-slate-500">AFC Core Program · ต้องผ่านระดับก่อนหน้าก่อน จึงสมัครระดับถัดไปได้</p>
          </div>
          <div className="hidden grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,15rem)_5rem_4rem_1.25rem] gap-4 border-b border-slate-200 py-2 text-xs text-slate-500 md:grid">
            <span>ระดับ</span>
            <span>หลักสูตร</span>
            <span>สำหรับ</span>
            <span className="text-right">ชั่วโมง</span>
            <span className="text-right">วัน</span>
            <span />
          </div>
          {coreProgramSteps.map((s) => {
            const tone = levelTone(s.level);
            const parts = [
              { label: "ทฤษฎี", hours: s.theoryHours },
              { label: "ปฏิบัติ", hours: s.practicalHours },
              { label: "ประสบการณ์ / ดูงาน", hours: s.experienceHours },
            ];
            return (
              <details key={s.level} id={`level-${s.level}`} className="group scroll-mt-20 border-b border-slate-200">
                <summary className="grid cursor-pointer list-none grid-cols-[3.5rem_minmax(0,1fr)_1.25rem] items-center gap-4 py-5 hover:bg-slate-50 md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,15rem)_5rem_4rem_1.25rem] [&::-webkit-details-marker]:hidden">
                  <span className={`${h} text-3xl font-semibold leading-none sm:text-4xl`} style={{ color: tone.hex }}>
                    {s.level}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-slate-900">{s.title}</span>
                    <span className="mt-0.5 block text-sm text-slate-500 md:hidden">
                      {s.ageGroup} · {s.totalHours} ชม. · {s.days} วัน
                    </span>
                  </span>
                  <span className="hidden text-sm text-slate-600 md:block">{s.ageGroup}</span>
                  <span className="hidden text-right text-sm font-semibold tabular-nums text-slate-900 md:block">{s.totalHours}</span>
                  <span className="hidden text-right text-sm tabular-nums text-slate-700 md:block">{s.days}</span>
                  <ChevronDown className="h-5 w-5 text-slate-400 group-open:rotate-180" aria-hidden />
                </summary>
                <div className="grid gap-8 pb-8 md:pl-22 lg:grid-cols-2 lg:gap-12">
                  <div>
                    <p className="text-sm leading-relaxed text-slate-600">{s.description}</p>
                    <dl className="mt-5 grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200">
                      {parts.map((p) => (
                        <div key={p.label} className="flex flex-col-reverse py-3 pl-3 first:pl-0">
                          <dt className="text-xs text-slate-500">{p.label}</dt>
                          <dd className="text-lg font-semibold tabular-nums text-slate-900">
                            {p.hours} <span className="text-xs font-normal text-slate-500">ชม.</span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">รายวิชา {s.subjects.length} วิชา</p>
                    <ol className="mt-2 grid gap-x-8 text-sm text-slate-800 sm:grid-cols-2">
                      {s.subjects.map((subject, i) => (
                        <li key={subject} className="flex gap-3 border-b border-slate-100 py-2">
                          <span className="w-5 flex-none text-right tabular-nums text-slate-400">{i + 1}.</span>
                          {subject}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </details>
            );
          })}

          <div id="specialist" className="scroll-mt-20 pt-16">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b-2 pb-3" style={{ borderColor: NAVY }}>
              <h3 className="text-xl font-semibold text-slate-900">หลักสูตรเฉพาะทาง</h3>
              <p className="text-sm text-slate-500">หลักสูตรของ AFC สำหรับผู้ฝึกสอนเฉพาะด้าน แบ่งเป็น 3 ระดับ C · B · A</p>
            </div>
            <div className="grid gap-x-12 md:grid-cols-2">
              {specialistPrograms.map((g) => (
                <div key={g.code} className="pt-6">
                  <p className="text-lg font-semibold text-slate-900">{g.titleTh}</p>
                  <p className="text-sm text-slate-500">{g.title}</p>
                  <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
                    {g.levels.map((l) => (
                      <li key={l.level} className="flex items-center gap-4 py-3">
                        <span className={`${h} w-6 text-xl font-semibold`} style={{ color: g.hex }}>
                          {l.level}
                        </span>
                        <span className="text-sm font-medium text-slate-800">{l.title}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== ขั้นตอนการสมัคร ===== */}
      <section id="how" className="scroll-mt-16 bg-adm-bg py-16 sm:py-20">
        <div className={WRAP}>
          <Heading title="ขั้นตอนการสมัคร" sub="ทุกขั้นตอนทำออนไลน์ ตั้งแต่สมัคร ติดตามผล จนถึงรับใบอนุญาต" />
          <ol className="mt-8 grid gap-8 border-t border-slate-300 pt-8 md:grid-cols-3 md:gap-12">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <p className="text-sm font-semibold text-slate-500">ขั้นที่ {i + 1}</p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 border-t border-slate-300 pt-8">
            <Actions primary={primary} secondary={secondary} className="" />
          </div>
        </div>
      </section>

      <footer className="bg-[#031a2c] py-10 text-white/60">
        <div className={`${WRAP} flex flex-wrap items-center justify-between gap-4 text-xs`}>
          <span className="flex items-center gap-3">
            <BrandLogo tone="white" className="h-9" />
            <span className="h-7 w-px bg-white/20" />
            <CoachCentreLogo tone="white" className="h-5" />
            <span className="ml-2 max-w-xs leading-relaxed">ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</span>
          </span>
          <span>Coach Education · AFC Coaching Convention</span>
        </div>
      </footer>
    </div>
  );
}

function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-3xl font-semibold leading-tight sm:text-4xl" style={{ color: NAVY }}>
        {title}
      </h2>
      {sub && <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">{sub}</p>}
    </div>
  );
}

function PrimaryLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex h-11 flex-none items-center gap-2 rounded-xl bg-adm-blue px-5 text-[15px] font-medium text-white transition-colors hover:bg-adm-blue-dark">
      {label}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

type Cta = { href: string; label: string };

function Actions({ primary, secondary, className = "mt-7" }: { primary: Cta; secondary: Cta | null; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${className}`}>
      <PrimaryLink href={primary.href} label={primary.label} />
      {secondary && (
        <Link href={secondary.href} className="text-sm font-semibold text-[#031a2c] underline decoration-slate-300 underline-offset-4 hover:decoration-[#031a2c]">
          {secondary.label}
        </Link>
      )}
    </div>
  );
}
