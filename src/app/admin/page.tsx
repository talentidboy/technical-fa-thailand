import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { AREAS, can, canManage } from "@/lib/auth/permissions";
import { logout } from "@/app/login/actions";
import { areasFor, type AdminArea } from "@/components/admin/areas";
import { DEPARTMENTS, type Department } from "@/components/home/departments";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { staffLoginPath } from "@/lib/auth/staff-login";
import { ArrowRight, House, LogOut, Settings, ShieldCheck, TriangleAlert } from "lucide-react";

export const metadata: Metadata = { title: "ระบบจัดการ | FA Thailand Technical" };

// หน้าแรกของแอดมิน/เจ้าหน้าที่หลังเข้าสู่ระบบ: เมนูใหญ่เลือกระบบจัดการที่จะเข้า
// ระบบหลัก = การ์ดภาพ + โลโก้ของหมวด (ภาพชุดเดียวกับการ์ดหน้าแรกของเว็บ) · งานทั่วไป = การ์ดเล็กแถวล่าง
// เข้าแล้วแต่ละหมวดไม่มีปุ่มสลับไปหมวดอื่น — จะไปหมวดอื่นต้องกลับมาที่หน้านี้ (ลิงก์ "ระบบจัดการทั้งหมด" บนสุดของแถบซ้าย)
export default async function AdminHubPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireStaff();
  const { denied: deniedKey } = await searchParams;
  const denied = AREAS.find((a) => a.key === deniedKey && !can(user, a.key));
  const isAdmin = user.role === "ADMIN";
  const manager = canManage(user, "coach");
  const academy = can(user, "academy");
  const zero = Promise.resolve(0);

  // งานที่รอดำเนินการของแต่ละหมวด — แสดงเป็นป้ายบนการ์ด
  const [editRequests, renewals, applicants, errors, academyApps, academyMembers] = await Promise.all([
    manager ? prisma.profileEditRequest.count({ where: { status: "PENDING" } }) : zero,
    manager ? prisma.licenseRenewal.count({ where: { status: "PENDING" } }) : zero,
    manager ? prisma.application.count({ where: { status: "PENDING" } }) : zero,
    isAdmin ? prisma.errorLog.count({ where: { resolved: false } }).catch(() => 0) : zero,
    academy ? prisma.academyApplication.count({ where: { status: "SUBMITTED" } }) : zero,
    academy ? prisma.academyMember.count({ where: { status: "PENDING" } }) : zero,
  ]);
  const pendingBy: Record<string, number> = {
    coach: editRequests + renewals + applicants,
    academy: academyApps + academyMembers,
  };
  const pendingTotal = Object.values(pendingBy).reduce((s, n) => s + n, 0);

  const areas = areasFor(user).map((a) => ({ a, d: DEPARTMENTS.find((d) => d.key === a.key) }));
  const systems = areas.filter((x) => x.d);
  const general = areas.filter((x) => !x.d);
  const now = new Date();

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="relative overflow-hidden bg-[#04223a] text-white">
        <div className="h-1 bg-amber-400" />
        <PitchLines />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-8">
          <div className="flex h-16 items-center gap-3">
            <Link href="/admin" className="flex min-w-0 items-center gap-3">
              <BrandLogo tone="white" className="h-9" priority />
              <span className="min-w-0 border-l border-white/20 pl-3 leading-tight">
                <span className="block truncate text-sm font-semibold">ระบบจัดการ</span>
                <span className="block truncate text-xs text-white/60">ฝ่ายเทคนิค · FA Thailand</span>
              </span>
            </Link>
            <nav aria-label="บัญชี" className="ml-auto flex flex-none items-center gap-1 text-sm">
              <Link href="/technical" title="หน้าแรกของเว็บ" className={ghost}>
                <House className="h-4 w-4" />
                <span className="hidden sm:inline">หน้าเว็บ</span>
              </Link>
              <Link href="/settings" title="ตั้งค่าบัญชี / เปลี่ยนรหัสผ่าน" className={ghost}>
                <Settings className="h-4 w-4" />
                <span className="hidden max-w-48 truncate md:inline">{user.email}</span>
              </Link>
              <form action={logout}>
                <button type="submit" className={ghost}>
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">ออกจากระบบ</span>
                </button>
              </form>
            </nav>
          </div>

          <div className="pb-24 pt-8 sm:pb-28 sm:pt-12">
            <p className="text-sm text-white/60">
              {now.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">เลือกระบบที่ต้องการจัดการ</h1>
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              {pendingTotal > 0 ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-amber-200 ring-1 ring-amber-300/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                  มีงานรอดำเนินการ {pendingTotal.toLocaleString()} รายการ
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-white/70 ring-1 ring-white/15">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  ไม่มีงานค้าง
                </span>
              )}
              {errors > 0 && (
                <Link href="/errors" className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-red-100 ring-1 ring-red-400/30 hover:bg-red-500/25">
                  <TriangleAlert className="h-3.5 w-3.5" />
                  ข้อผิดพลาดของระบบที่ยังไม่แก้ {errors.toLocaleString()}
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="relative mx-auto -mt-16 max-w-6xl px-4 pb-16 sm:-mt-20 sm:px-8">
        {denied && (
          <p role="alert" className="mb-5 rounded-xl bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">
            บัญชีของคุณไม่มีสิทธิ์เข้า “{denied.label}” ถ้าต้องใช้งานส่วนนี้ ให้แจ้งผู้ดูแลระบบ
          </p>
        )}
        {areas.length === 0 && <p className="rounded-xl bg-white px-6 py-10 text-center text-sm text-slate-600 ring-1 ring-slate-200">บัญชีนี้ยังไม่ได้รับสิทธิ์เข้าส่วนใด ให้แจ้งผู้ดูแลระบบ</p>}
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {systems.map(({ a, d }) => (
            <li key={a.key}>
              <SystemCard a={a} d={d!} pending={pendingBy[a.key] ?? 0} />
            </li>
          ))}
        </ul>

        {general.length > 0 && (
          <section aria-labelledby="general" className="mt-12">
            <h2 id="general" className="text-sm font-semibold text-slate-500">
              งานทั่วไป
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {general.map(({ a }) => {
                const Icon = a.icon;
                return (
                  <li key={a.key}>
                    <Link
                      href={a.href}
                      className="group flex h-full items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200 transition-shadow hover:shadow-[0_8px_24px_-12px_rgb(15_23_42/0.25)]"
                    >
                      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg" style={{ background: `${a.hex}14`, color: a.hex }}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-slate-900">{a.label}</span>
                        <span className="block truncate text-xs text-slate-500">{a.desc}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 flex-none text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-600" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* ลิงก์ลับสำหรับเข้าสู่ระบบเจ้าหน้าที่ — หน้า /login ทั่วไปไม่รับบัญชีเจ้าหน้าที่ (lib/auth/staff-login.ts) */}
        <section aria-labelledby="staff-link" className="mt-12 flex flex-col gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row sm:items-center">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[#04223a]/8 text-[#04223a]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="staff-link" className="font-medium text-slate-900">
              ลิงก์เข้าสู่ระบบเจ้าหน้าที่
            </h2>
            <p className="text-xs leading-relaxed text-slate-500">
              บุ๊กมาร์กไว้ และส่งให้เฉพาะเจ้าหน้าที่ — หน้าเข้าสู่ระบบทั่วไปไม่รับบัญชีเจ้าหน้าที่ และไม่มีลิงก์นี้อยู่ที่ไหนในเว็บ
            </p>
            <p className="mt-1 truncate font-mono text-xs text-slate-700">{staffLoginPath()}</p>
          </div>
          <CopyLinkButton path={staffLoginPath()} label="คัดลอกลิงก์" />
        </section>
      </main>
    </div>
  );
}

const ghost = "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white";

// การ์ดระบบหลัก: ภาพประจำหมวดไล่สีประจำหมวด + โลโก้บนป้ายขาว · ชื่อ คำอธิบาย และปุ่มเข้าระบบ
function SystemCard({ a, d, pending }: { a: AdminArea; d: Department; pending: number }) {
  const Icon = a.icon;
  return (
    <Link
      href={a.href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_3px_rgb(15_23_42/0.08)] ring-1 ring-slate-200/80 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_22px_44px_-22px_rgb(15_23_42/0.45)]"
    >
      <div className="relative h-36 overflow-hidden" style={{ background: a.hex }}>
        {d.image && (
          <Image
            src={d.image}
            alt=""
            fill
            sizes="(min-width: 1024px) 22rem, (min-width: 640px) 50vw, 100vw"
            placeholder={typeof d.image === "string" ? "empty" : "blur"}
            style={d.imagePosition ? { objectPosition: d.imagePosition } : undefined}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${a.hex} 0%, ${a.hex}b3 45%, ${a.hex}40 100%)` }} />
        {pending > 0 && (
          <span className="absolute right-4 top-4 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-semibold text-[#04223a] shadow-sm">รอดำเนินการ {pending.toLocaleString()}</span>
        )}
        <span className="absolute bottom-4 left-5 flex h-12 min-w-12 items-center justify-center rounded-xl bg-white px-2 shadow-md">
          {d.logo ? (
            <Image src={d.logo} alt="" sizes="180px" className="h-7 w-auto" />
          ) : d.badge ? (
            <span className="relative h-9 w-9">
              <Image src={d.badge} alt="" fill sizes="36px" className="object-contain" />
            </span>
          ) : (
            <Icon className="h-6 w-6" style={{ color: a.hex }} />
          )}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="text-lg font-semibold text-slate-900">{a.label}</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-500">{a.desc}</p>
        <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium text-slate-900">
          เข้าระบบจัดการ
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

// เส้นสนามฟุตบอลจางๆ มุมขวาของแถบหัว (วงกลมกลางสนาม + เส้นแบ่งครึ่ง)
function PitchLines() {
  return (
    <svg aria-hidden viewBox="0 0 400 300" className="pointer-events-none absolute -right-24 top-1/2 h-104 -translate-y-1/2 text-white/6 sm:-right-10" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="1" y="1" width="398" height="298" />
      <line x1="200" y1="1" x2="200" y2="299" />
      <circle cx="200" cy="150" r="58" />
      <circle cx="200" cy="150" r="3" fill="currentColor" />
      <rect x="1" y="80" width="60" height="140" />
      <rect x="339" y="80" width="60" height="140" />
    </svg>
  );
}
