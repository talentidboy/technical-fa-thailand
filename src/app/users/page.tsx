import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Minus, UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AREAS, HAS_LEVELS, STAFF_ROLES, accessOf, can, type Area, type StaffRole } from "@/lib/auth/permissions";
import { PageHeader, Panel, btn } from "@/components/admin/ui";

export const metadata: Metadata = { title: "ผู้ใช้งานระบบ" };

const when = (d: Date) => d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium" });

// บัญชีของผู้ใช้ภายนอก — จัดการในส่วนของตัวเอง (แต่ละแบบเข้าได้เฉพาะหน้าของตัวเอง)
const OUTSIDE = [
  { role: "COACH", label: "ผู้ฝึกสอน", href: "/coaches/accounts" },
  { role: "INSTRUCTOR", label: "วิทยากร", href: "/instructors" },
  { role: "ACADEMY", label: "ผู้ดูแลอคาเดมี", href: "/academies/manage/accounts" },
  { role: "SCOUT", label: "สเกาต์ Talent ID", href: "/talent-id/manage/scouts" },
  { role: "PLAYER", label: "นักกีฬา Talent ID", href: "/talent-id/manage/players" },
];

// ใครเข้าส่วนไหนได้: ตารางคน × ส่วน · กดชื่อเพื่อแก้สิทธิ์ · กดหัวคอลัมน์เพื่อดูเฉพาะคนที่เข้าส่วนนั้นได้
export default async function UsersPage({ searchParams }: { searchParams: Promise<{ area?: string }> }) {
  const me = await getCurrentUser();
  if (me?.role !== "ADMIN") redirect("/admin");
  const areaKey = (await searchParams).area;
  const area = AREAS.find((a) => a.key === areaKey);

  const [all, counts] = await Promise.all([
    prisma.systemUser.findMany({
      where: { role: { in: Object.keys(STAFF_ROLES) } },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: { id: true, email: true, name: true, role: true, permissions: true, isActive: true, lastLoginAt: true },
    }),
    prisma.systemUser.groupBy({ by: ["role"], _count: { _all: true } }),
  ]);
  const users = area ? all.filter((u) => can(u, area.key)) : all;
  const countOf = (role: string) => counts.find((c) => c.role === role)?._count._all ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8">
      <PageHeader
        title="ผู้ใช้งานระบบ"
        description="ดูว่าใครเข้าส่วนไหนได้ กดที่ชื่อเพื่อแก้สิทธิ์ ตั้งรหัสผ่านใหม่ หรือระงับบัญชี"
        actions={
          <Link href="/users/new" className={btn.primary}>
            <UserPlus className="h-4 w-4" />
            เพิ่มผู้ใช้งาน
          </Link>
        }
      />

      <Panel
        flush
        title={area ? `เข้า “${area.label}” ได้ ${users.length} บัญชี` : `เจ้าหน้าที่ ${users.length} บัญชี`}
        description={area ? undefined : "กดชื่อส่วนที่หัวตารางเพื่อดูเฉพาะคนที่เข้าส่วนนั้นได้"}
        actions={
          area && (
            <Link href="/users" className={btn.small}>
              ดูทั้งหมด
            </Link>
          )
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-5xl text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-600">
                <th scope="col" className="px-6 py-3 text-left font-medium">
                  ผู้ใช้งาน
                </th>
                {AREAS.map((a) => (
                  <th key={a.key} scope="col" className="px-1 py-2 text-center font-medium">
                    <Link href={`/users?area=${a.key}`} aria-current={a === area ? "true" : undefined} title={a.label} className={`inline-block rounded-md px-2 py-1 ${a === area ? "bg-[#04223a] text-white" : "hover:bg-slate-100"}`}>
                      {a.short}
                    </Link>
                  </th>
                ))}
                <th scope="col" className="px-6 py-3 text-right font-medium">
                  เข้าล่าสุด
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className={u.isActive ? "hover:bg-slate-50" : "bg-slate-50 text-slate-500"}>
                  <th scope="row" className="px-6 py-3.5 text-left font-normal">
                    <Link href={`/users/${u.id}`} className="font-semibold text-slate-900 hover:underline">
                      {u.name || u.email}
                    </Link>
                    <span className="mt-0.5 block text-xs text-slate-600">
                      {u.name && `${u.email} · `}
                      {STAFF_ROLES[u.role as StaffRole].label}
                      {u.id === me.id && " · บัญชีของคุณ"}
                      {!u.isActive && <span className="ml-1.5 rounded bg-red-50 px-1.5 py-0.5 font-medium text-red-700">ระงับอยู่</span>}
                    </span>
                  </th>
                  {AREAS.map((a) => (
                    <td key={a.key} className="px-1 py-3.5 text-center">
                      <AccessMark user={u} area={a.key} />
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-6 py-3.5 text-right text-xs text-slate-600">{u.lastLoginAt ? when(u.lastLoginAt) : "ยังไม่เคยเข้า"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <section aria-labelledby="outside" className="mt-10">
        <h2 id="outside" className="text-base font-semibold text-slate-900">
          บัญชีผู้ใช้ภายนอก
        </h2>
        <p className="mt-1 text-sm text-slate-600">เข้าได้เฉพาะหน้าของตัวเอง ไม่เห็นระบบจัดการ</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {OUTSIDE.map((o) => (
            <li key={o.role}>
              <Link href={o.href} className="flex h-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-400">
                <span>
                  <span className="block text-sm text-slate-600">{o.label}</span>
                  <span className="mt-1 block text-xl font-semibold tabular-nums text-slate-900">{countOf(o.role).toLocaleString()}</span>
                </span>
                <ArrowRight className="h-4 w-4 flex-none text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AccessMark({ user, area }: { user: { role: string; permissions: string | null }; area: Area }) {
  const access = accessOf(user, area);
  if (access === "none") return <Minus aria-label="เข้าไม่ได้" className="mx-auto h-4 w-4 text-slate-300" />;
  if (HAS_LEVELS.includes(area)) return <span className={`rounded-md px-2 py-1 text-xs font-medium ${access === "manage" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{access === "manage" ? "จัดการ" : "ดูข้อมูล"}</span>;
  return <Check aria-label="เข้าได้" className="mx-auto h-5 w-5 text-emerald-600" />;
}
