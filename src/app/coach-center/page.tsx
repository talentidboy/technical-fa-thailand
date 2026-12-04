import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { coachCentreBg } from "@/lib/section-images";
import { LIVE_APPLICATION_STATUSES } from "@/lib/course/workflow";
import { coreProgramSteps } from "@/lib/coach/program";
import { Reveal } from "@/components/g15/Reveal";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { CoachCentreLogo } from "@/components/brand/SectionLogos";
import { CountUp } from "@/components/play-and-learn/CountUp";
import { CoachHeader } from "@/components/coach/CoachHeader";
import { LicenceFan } from "@/components/coach/LicenceFan";
import { CoursesSection } from "@/components/course/CoursesSection";
import { display, levelTone } from "@/components/coach/CoachUi";
import styles from "@/components/coach/coach.module.css";
import { ArrowRight, CalendarDays, Clock, LogIn, MapPin, Settings, ShieldCheck, UserPlus, UserRound, Users } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import { OfficialPartners } from "@/components/OfficialPartners";

export const metadata = pageMeta({
  title: "ศูนย์อบรมผู้ฝึกสอนฟุตบอล",
  description:
    "สมัครอบรมผู้ฝึกสอนฟุตบอลหลักสูตร AFC 5 ระดับ G · C · B · A · PRO และหลักสูตรผู้รักษาประตู / ฟิตเนส — ดูรุ่นที่เปิดรับสมัคร ชั่วโมงเรียน รายวิชา และตรวจสอบใบอนุญาตผู้ฝึกสอน ของสมาคมกีฬาฟุตบอลแห่งประเทศไทย",
  path: "/coach-center",
});

const h = display.className;
const TZ = { timeZone: "Asia/Bangkok" } as const;
const GOLD = "#e3bb63";

function formatDate(date: Date | null) {
  if (!date) return null;
  return date.toLocaleDateString("th-TH", { ...TZ, year: "numeric", month: "short", day: "numeric" });
}

const STEPS = [
  { title: "สมัครออนไลน์", text: "เลือกรุ่นที่เปิดรับ กรอกใบสมัครครั้งเดียว ระบบสร้างบัญชีผู้ฝึกสอนให้ทันที — ไม่ต้องมีบัญชีมาก่อน" },
  { title: "เข้ารับการอบรม", text: "เจ้าหน้าที่ตรวจสอบและอนุมัติ ติดตามสถานะใบสมัครได้ในหน้าของคุณ" },
  { title: "รับใบอนุญาตออนไลน์", text: "ผ่านการอบรมแล้ว ดาวน์โหลด Diploma / Licence ได้เอง และยื่นต่ออายุออนไลน์เมื่อใกล้หมดอายุ" },
];

// ศูนย์อบรมผู้ฝึกสอน — หน้าเดียวของงานอบรมผู้ฝึกสอน (รวมหน้า /courses เดิมเข้ามาแล้ว): รุ่นที่เปิดรับสมัคร → หลักสูตรทั้ง 3 สาย → ขั้นตอนการสมัคร
// ดูได้โดยไม่ต้องล็อกอิน (สมัครจริงต้องมีบัญชี) · ผู้ฝึกสอนที่ล็อกอินแล้วดูหลักสูตรได้ด้วย มีปุ่มกลับหน้าของฉัน
// แอดมิน/เจ้าหน้าที่มีปุ่ม "จัดการข้อมูล" เข้าหลังบ้าน (/dashboard) เหมือนหน้าเว็บทุกหมวด
export default async function CoachCenterPage() {
  const currentUser = await getCurrentUser();
  const isCoach = currentUser?.role === "COACH";
  const canManage = currentUser?.role === "ADMIN" || currentUser?.role === "STAFF";

  const [openSessions, coachCount, licenseCount] = await Promise.all([
    prisma.courseSession.findMany({
      where: { status: "OPEN" },
      include: {
        course: { select: { title: true, courseType: true, licenseType: true } },
        _count: { select: { applications: { where: { status: { in: LIVE_APPLICATION_STATUSES } } } } },
      },
      orderBy: [{ applicationDeadline: "asc" }, { startDate: "asc" }],
    }),
    prisma.coach.count({ where: { licenseRecords: { some: {} } } }),
    prisma.licenseRecord.count(),
  ]);
  const now = new Date();
  const totalHours = coreProgramSteps.reduce((s, c) => s + c.totalHours, 0);
  const hasOpen = openSessions.length > 0;

  // ตัวเลขใต้ฮีโร่: ข้อมูลจริงจากระบบ + ภาพรวมหลักสูตร · "รุ่นที่เปิดรับสมัคร" แสดงเฉพาะตอนมีรุ่นเปิด
  const stats = [
    { value: coachCount.toLocaleString("en-US"), label: "ผู้ฝึกสอนที่มีใบอนุญาต" },
    { value: licenseCount.toLocaleString("en-US"), label: "ใบอนุญาตที่ออกแล้ว" },
    { value: String(coreProgramSteps.length), label: "ระดับใบอนุญาต G → PRO" },
    { value: totalHours.toLocaleString("en-US"), label: "ชั่วโมงเรียนรวม G → PRO" },
    ...(hasOpen ? [{ value: String(openSessions.length), label: "รุ่นที่เปิดรับสมัคร" }] : []),
  ];

  // ปุ่มหลัก/รองตามสถานะผู้ชม — ใช้ทั้งในฮีโร่และแถบขั้นตอนการสมัครท้ายหน้า
  const primary = hasOpen
    ? { href: "#open", label: `ดูรุ่นที่เปิดรับสมัคร (${openSessions.length})` }
    : currentUser
      ? { href: "#courses", label: "ดูหลักสูตรทุกระดับ" }
      : { href: "/register", label: "สมัครบัญชีผู้ฝึกสอน" };
  const secondary = isCoach
    ? { href: "/me", label: "ไปหน้าของฉัน" }
    : currentUser
      ? null
      : { href: "/coach-center/login", label: "มีบัญชีแล้ว — เข้าสู่ระบบ" };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f6f4ef] text-slate-900" style={{ "--paper": "#f6f4ef" } as React.CSSProperties}>
      <CoachHeader
        links={[
          { href: "#open", label: "รุ่นที่เปิดรับสมัคร" },
          { href: "#courses", label: "หลักสูตรอบรม" },
          { href: "#specialist", label: "หลักสูตรเฉพาะทาง" },
          { href: "#how", label: "ขั้นตอนการสมัคร" },
          { href: "/verify", label: "ตรวจสอบใบอนุญาต" },
        ]}
        cta={
          canManage ? (
            <Link href="/dashboard" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#e3bb63] px-3 text-sm font-semibold text-[#031a2c] hover:bg-[#ecc97b] sm:px-4">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">จัดการข้อมูล</span>
            </Link>
          ) : isCoach ? (
            <Link href="/me" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#e3bb63] px-3 text-sm font-semibold text-[#031a2c] hover:bg-[#ecc97b] sm:px-4">
              <UserRound className="h-4 w-4" />
              <span className="hidden sm:inline">หน้าของฉัน</span>
            </Link>
          ) : (
            <Link href="/coach-center/login" className="hidden h-10 items-center gap-1.5 rounded-lg bg-[#e3bb63] px-4 text-sm font-semibold text-[#031a2c] hover:bg-[#ecc97b] sm:inline-flex">
              <LogIn className="h-4 w-4" />
              เข้าสู่ระบบ
            </Link>
          )
        }
      />

      {/* ===== ฮีโร่: พื้นกรมท่า + ภาพการอบรมจางๆ + บัตรใบอนุญาต 5 ระดับ (กดบัตรแล้วเลื่อนไปที่ระดับนั้น) ===== */}
      <section className="relative isolate overflow-hidden bg-[#031a2c] text-white">
        <Image src={coachCentreBg} alt="" fill priority placeholder="blur" sizes="100vw" className="-z-20 object-cover object-[60%_30%] opacity-20 grayscale" />
        <div className="absolute -left-40 -top-40 -z-10 h-136 w-136 rounded-full bg-[#e3bb63]/10 blur-3xl" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-end gap-12 px-4 pb-14 pt-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:pb-20 lg:pt-24">
          <div>
            <p className="flex items-center gap-3 text-sm font-medium text-white/70">
              <span className="h-px w-10 flex-none" style={{ background: GOLD }} />
              Coach Education · มาตรฐาน AFC
            </p>
            <h1 className={`${h} mt-5 text-5xl font-semibold leading-[1.05] sm:text-7xl`}>
              ศูนย์อบรม
              <br />
              ผู้ฝึกสอน<span style={{ color: GOLD }}>ฟุตบอล</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              พัฒนาผู้ฝึกสอนฟุตบอลไทยตามมาตรฐานสมาพันธ์ฟุตบอลเอเชีย ตั้งแต่ระดับพื้นฐาน G จนถึง PRO — ดูหลักสูตร สมัครอบรม ติดตามผล รับใบอนุญาต และต่ออายุได้ในที่เดียว
            </p>
            <CtaButtons primary={primary} secondary={secondary} />
            {/* ตรวจสอบใบอนุญาต — เดิมมีแค่ในเมนูด้านบน (ซ่อนบนมือถือ) */}
            <Link
              href="/verify"
              className="group mt-3 flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 backdrop-blur-sm transition-colors hover:bg-white/15 sm:mt-4 sm:inline-flex sm:w-auto"
            >
              <ShieldCheck className="h-4 w-4 flex-none" style={{ color: GOLD }} />
              ตรวจสอบใบอนุญาตผู้ฝึกสอน
              <ArrowRight className="h-4 w-4 flex-none text-white/60 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div>
            <LicenceFan />
          </div>
        </div>

        {/* ตัวเลขสรุป — เส้นคั่นจากช่องว่าง 1px บนพื้นโปร่ง (ตัดบรรทัดได้ทุกจำนวนช่อง) */}
        <div className="border-t border-white/10 bg-[#021424]/80">
          <dl className={`mx-auto grid max-w-7xl grid-cols-2 gap-px bg-white/10 ${stats.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse bg-[#021424] px-4 py-6 sm:px-6">
                <dt className="mt-1 text-xs text-white/55">{s.label}</dt>
                <dd className={`${h} text-3xl font-semibold tabular-nums sm:text-4xl`} style={{ color: GOLD }}>
                  <CountUp value={s.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ===== รุ่นที่เปิดรับสมัคร: ตั๋วเข้าอบรม ===== */}
      <section id="open" className="scroll-mt-16 px-4 py-20 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className={`${h} text-4xl font-semibold text-[#031a2c] sm:text-5xl`}>รุ่นอบรมที่เปิดรับสมัคร</h2>
              <p className="mt-2 text-sm text-slate-500">ยังไม่มีบัญชีก็สมัครได้ — ระบบสร้างบัญชีให้พร้อมกับใบสมัคร</p>
            </div>
            <a href="#courses" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#031a2c] hover:underline">
              รายละเอียดหลักสูตรทุกระดับ <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          {!hasOpen ? (
            <div className="flex overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
              <div className="hidden w-40 flex-none flex-col items-center justify-center bg-[#031a2c] text-white sm:flex">
                <CalendarDays className="h-8 w-8" style={{ color: GOLD }} />
                <span className="mt-2 text-xs text-white/60">รุ่นถัดไป</span>
              </div>
              <div className={`${styles.notch} relative flex flex-1 flex-col items-start justify-between gap-5 border-l-2 border-dashed border-slate-200 p-7 sm:flex-row sm:items-center`}>
                <div>
                  <p className={`${h} text-2xl font-semibold text-slate-900`}>ยังไม่มีรุ่นที่เปิดรับสมัครในขณะนี้</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {isCoach ? "เมื่อเปิดรุ่นใหม่ จะสมัครได้ทันทีจากหน้าของคุณ" : "สร้างบัญชีไว้ก่อน เมื่อเปิดรุ่นใหม่จะสมัครได้ทันทีจากหน้าของคุณ"}
                  </p>
                </div>
                {isCoach ? (
                  <Link href="/me" className="inline-flex h-11 flex-none items-center gap-2 rounded-lg bg-[#031a2c] px-5 text-sm font-semibold text-white hover:bg-[#073c5e]">
                    <UserRound className="h-4 w-4" />
                    ไปหน้าของฉัน
                  </Link>
                ) : !currentUser ? (
                  <Link href="/register" className="inline-flex h-11 flex-none items-center gap-2 rounded-lg bg-[#031a2c] px-5 text-sm font-semibold text-white hover:bg-[#073c5e]">
                    <UserPlus className="h-4 w-4" />
                    สมัครบัญชีผู้ฝึกสอน
                  </Link>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {openSessions.map((s, i) => {
                const isGeneral = s.course.courseType === "GENERAL";
                const color = isGeneral ? "#475569" : levelTone(s.course.licenseType).hex;
                const daysLeft = s.applicationDeadline ? Math.ceil((s.applicationDeadline.getTime() - now.getTime()) / 86_400_000) : null;
                const full = s.capacity != null && s._count.applications >= s.capacity;
                return (
                  <Reveal key={s.id} delay={i * 90}>
                    <article className="flex overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                      {/* ต้นขั้วตั๋ว: วันเริ่มอบรม */}
                      <div className="flex w-28 flex-none flex-col items-center justify-center px-3 py-6 text-white sm:w-36" style={{ background: color }}>
                        {s.startDate ? (
                          <>
                            <span className="text-xs font-semibold text-white/70">เริ่มอบรม</span>
                            <span className={`${h} mt-1 text-5xl font-semibold leading-none`}>{s.startDate.toLocaleDateString("th-TH", { ...TZ, day: "numeric" })}</span>
                            <span className="mt-1 text-sm font-medium">{s.startDate.toLocaleDateString("th-TH", { ...TZ, month: "short", year: "2-digit" })}</span>
                          </>
                        ) : (
                          <CalendarDays className="h-8 w-8" />
                        )}
                        <span className={`${h} mt-4 rounded-md bg-white/15 px-2 py-0.5 text-sm font-semibold`}>{isGeneral ? "GEN" : s.course.licenseType}</span>
                      </div>
                      {/* ตัวตั๋ว */}
                      <div className={`${styles.notch} relative flex min-w-0 flex-1 flex-col border-l-2 border-dashed border-slate-200 p-5 sm:p-6`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold" style={{ color }}>
                              {isGeneral ? "อบรมทั่วไป" : `License ${s.course.licenseType}`}
                            </p>
                            <h3 className={`${h} mt-0.5 text-xl font-semibold leading-snug text-slate-900 sm:text-2xl`}>{s.course.title}</h3>
                            <p className="text-sm text-slate-500">{s.name}</p>
                          </div>
                          {daysLeft != null && daysLeft >= 0 && (
                            <span className={`flex-none rounded-md px-2 py-1 text-[11px] font-semibold ${daysLeft <= 7 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"}`}>
                              {daysLeft === 0 ? "ปิดรับวันนี้" : `ปิดรับใน ${daysLeft} วัน`}
                            </span>
                          )}
                        </div>
                        <div className="mt-4 grid grid-cols-1 gap-2 text-sm text-slate-600 sm:grid-cols-2">
                          {(s.startDate || s.endDate) && (
                            <p className="flex items-center gap-2">
                              <CalendarDays className="h-4 w-4 flex-none text-slate-400" />
                              {formatDate(s.startDate)} – {formatDate(s.endDate)}
                            </p>
                          )}
                          {s.venue && (
                            <p className="flex min-w-0 items-center gap-2">
                              <MapPin className="h-4 w-4 flex-none text-slate-400" />
                              <span className="truncate">{s.venue}</span>
                            </p>
                          )}
                          {(s.applicationOpenDate || s.applicationDeadline) && (
                            <p className="flex items-center gap-2 text-xs text-slate-400 sm:col-span-2">
                              <Clock className="h-3.5 w-3.5 flex-none" />
                              รับสมัคร {formatDate(s.applicationOpenDate) ?? "ตั้งแต่วันนี้"} – {formatDate(s.applicationDeadline) ?? "ไม่กำหนด"}
                            </p>
                          )}
                        </div>
                        <div className="mt-auto flex items-end justify-between gap-4 pt-5">
                          {s.capacity != null ? (
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                                <Users className="h-3.5 w-3.5" />
                                สมัครแล้ว {s._count.applications}/{s.capacity} คน
                              </p>
                              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (s._count.applications / s.capacity) * 100)}%`, background: color }} />
                              </div>
                            </div>
                          ) : (
                            <span />
                          )}
                          {full ? (
                            <span className="inline-flex h-10 flex-none items-center rounded-lg bg-slate-100 px-4 text-sm font-semibold text-slate-500">เต็มแล้ว</span>
                          ) : (
                            <Link
                              href={`/apply/${s.id}`}
                              className="group inline-flex h-10 flex-none items-center gap-1.5 rounded-lg bg-[#031a2c] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#073c5e]"
                            >
                              สมัครรุ่นนี้
                              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ===== หลักสูตรทั้ง 3 สาย (เดิมอยู่หน้า /courses) ===== */}
      <CoursesSection />

      {/* ===== ขั้นตอนการสมัคร + ปุ่มเริ่มต้น ===== */}
      <section id="how" className="relative isolate scroll-mt-16 overflow-hidden bg-[#031a2c] px-4 py-20 text-white sm:px-6 sm:py-24">
        <div className="absolute -bottom-48 -right-40 -z-10 h-136 w-136 rounded-full bg-[#e3bb63]/10 blur-3xl" />
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={`${h} text-4xl font-semibold sm:text-5xl`}>
              สมัครอบรม <span style={{ color: GOLD }}>3 ขั้นตอน</span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-white/60">ทุกขั้นตอนทำออนไลน์ — ตั้งแต่สมัคร ติดตามผล จนถึงรับใบอนุญาต</p>
          </div>
          <ol className="relative mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            <span aria-hidden className="absolute left-7 right-[16%] top-7 hidden h-px bg-white/15 md:block" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <Reveal delay={i * 110}>
                  <span className={`${h} relative flex h-14 w-14 items-center justify-center rounded-full border-2 bg-[#031a2c] text-xl font-semibold`} style={{ borderColor: GOLD, color: GOLD }}>
                    {i + 1}
                  </span>
                  <p className={`${h} mt-5 text-2xl font-semibold`}>{s.title}</p>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/65">{s.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
          <CtaButtons primary={primary} secondary={secondary} className="mt-14 border-t border-white/10 pt-10" />
        </div>
      </section>

      <OfficialPartners />
      <footer className="border-t border-white/10 bg-[#021424] px-4 py-10 text-white/60 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 text-xs">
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

type Cta = { href: string; label: string };

function CtaButtons({ primary, secondary, className = "mt-9" }: { primary: Cta; secondary: Cta | null; className?: string }) {
  return (
    <div className={`flex flex-col gap-3 sm:flex-row ${className}`}>
      <Link
        href={primary.href}
        className="group inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#e3bb63] px-6 text-sm font-semibold text-[#031a2c] transition-colors hover:bg-[#ecc97b]"
      >
        {primary.label}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
      {secondary && (
        <Link href={secondary.href} className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-white/30 px-6 text-sm font-semibold hover:bg-white/10">
          {secondary.label}
        </Link>
      )}
    </div>
  );
}
