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
// เข้าแล้วแต่ละหมวดไม่มีปุ่มสลับไปหมวดอื่น — จะไปหมวดอื่นต้องกลับมาที่หน้านี้ (ลิงก์ "เลือกระบบอื่น" ท้ายแถบซ้าย)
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

  return (
    <div className="min-h-screen bg-adm-bg text-adm-ink">
      <header className="border-b border-adm-line bg-white">
        <div className="mx-auto flex h-18 max-w-6xl items-center gap-3 px-4 sm:px-8">
          <Link href="/admin" className="flex min-w-0 items-center gap-3">
            <BrandLogo tone="navy" className="h-9" priority />
            <span className="truncate text-[15px] font-semibold">ระบบจัดการ</span>
          </Link>
          <nav aria-label="บัญชี" className="ml-auto flex flex-none items-center gap-1">
            <Link href="/technical" title="หน้าแรกของเว็บ" className={top}>
              <House className="h-5 w-5" strokeWidth={1.8} />
              <span className="hidden sm:inline">หน้าเว็บ</span>
            </Link>
            <Link href="/settings" title="ตั้งค่าบัญชี / เปลี่ยนรหัสผ่าน" className={top}>
              <Settings className="h-5 w-5" strokeWidth={1.8} />
              <span className="hidden max-w-48 truncate md:inline">{user.email}</span>
            </Link>
            <form action={logout}>
              <button type="submit" title="ออกจากระบบ" className={top}>
                <LogOut className="h-5 w-5" strokeWidth={1.8} />
                <span className="hidden sm:inline">ออกจากระบบ</span>
              </button>
            </form>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-8 sm:pt-12">
        <div className="mb-8">
          <h1 className="normal-case text-[1.75rem] font-semibold leading-tight">เลือกระบบที่ต้องการจัดการ</h1>
          <p className="mt-1.5 text-[15px] text-adm-soft">{pendingTotal > 0 ? `มีงานรอดำเนินการ ${pendingTotal.toLocaleString()} รายการ` : "ไม่มีงานค้าง"}</p>
        </div>
        {errors > 0 && (
          <Link href="/errors" className="mb-5 flex items-center gap-3 rounded-2xl bg-red-50 px-5 py-3.5 text-[15px] font-medium text-red-800 ring-1 ring-red-200 hover:bg-red-100">
            <TriangleAlert className="h-5 w-5 flex-none" />
            ข้อผิดพลาดของระบบที่ยังไม่แก้ {errors.toLocaleString()} รายการ
          </Link>
        )}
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
            <h2 id="general" className="text-sm font-semibold text-adm-soft">
              งานทั่วไป
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {general.map(({ a }) => {
                const Icon = a.icon;
                return (
                  <li key={a.key}>
                    <Link
                      href={a.href}
                      className="group flex h-full items-center gap-3 rounded-2xl bg-white p-5 shadow-adm transition-shadow hover:shadow-lg"
                    >
                      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg" style={{ background: `${a.hex}14`, color: a.hex }}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-adm-ink">{a.label}</span>
                        <span className="block truncate text-[13px] text-adm-soft">{a.desc}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 flex-none text-slate-300 group-hover:text-slate-600" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* ลิงก์ลับสำหรับเข้าสู่ระบบเจ้าหน้าที่ — หน้า /login ทั่วไปไม่รับบัญชีเจ้าหน้าที่ (lib/auth/staff-login.ts) */}
        <section aria-labelledby="staff-link" className="mt-12 flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-adm sm:flex-row sm:items-center">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-adm-tint text-adm-blue">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="staff-link" className="font-medium text-adm-ink">
              ลิงก์เข้าสู่ระบบเจ้าหน้าที่
            </h2>
            <p className="text-[13px] leading-relaxed text-adm-soft">
              บุ๊กมาร์กไว้ และส่งให้เฉพาะเจ้าหน้าที่ — หน้าเข้าสู่ระบบทั่วไปไม่รับบัญชีเจ้าหน้าที่ และไม่มีลิงก์นี้อยู่ที่ไหนในเว็บ
            </p>
            <p className="mt-1 truncate font-mono text-[13px] text-adm-ink">{staffLoginPath()}</p>
          </div>
          <CopyLinkButton path={staffLoginPath()} label="คัดลอกลิงก์" />
        </section>
      </main>
    </div>
  );
}

const top = "inline-flex h-11 items-center gap-2 rounded-xl px-3 text-[15px] font-medium text-adm-soft transition-colors hover:bg-adm-bg hover:text-adm-ink";

// การ์ดระบบหลัก: ภาพประจำหมวดไล่สีประจำหมวด + โลโก้บนป้ายขาว · ชื่อ คำอธิบาย และปุ่มเข้าระบบ
function SystemCard({ a, d, pending }: { a: AdminArea; d: Department; pending: number }) {
  const Icon = a.icon;
  return (
    <Link
      href={a.href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-adm transition-shadow hover:shadow-lg"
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
            className="object-cover"
          />
        )}
        {pending > 0 && (
          <span className="absolute right-4 top-4 rounded-full bg-amber-400 px-2.5 py-1 text-[13px] font-semibold text-adm-ink">รอดำเนินการ {pending.toLocaleString()}</span>
        )}
        <span className="absolute bottom-4 left-5 flex h-12 min-w-12 items-center justify-center rounded-xl bg-white px-2 shadow-adm">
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
        <h2 className="text-lg font-semibold text-adm-ink">{a.label}</h2>
        <p className="mt-1 text-sm leading-relaxed text-adm-soft">{a.desc}</p>
        <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium text-adm-ink">
          เข้าระบบจัดการ
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
