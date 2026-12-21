import { redirect } from "next/navigation";
import { KeyRound, Power, Trash2, UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireFaUser } from "@/lib/auth";
import { faLoginPath } from "@/lib/auth/staff-login";
import { Chip, EmptyBox, PageHeader, Panel, btn, inputCls, inputSmCls } from "@/components/admin/ui";
import { ResultForm } from "@/components/ui/ResultForm";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { createFaStaff, deleteFaStaff, resetFaStaffPassword, toggleFaStaff } from "../../actions";

export const metadata = { title: "ผู้ใช้งาน" };

const when = (d: Date | null) => (d ? d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" }) : "ยังไม่เคยเข้า");

// บัญชีเจ้าหน้าที่เว็บ FA Thailand (FA_STAFF) — เฉพาะผู้ดูแลระบบ · บัญชีเหล่านี้เข้าได้เฉพาะหลังบ้านเว็บ FA Thailand ไม่เห็นระบบฝ่ายเทคนิค
export default async function FaUsersPage() {
  const me = await requireFaUser();
  if (me.role !== "ADMIN") redirect("/fa-admin");
  const [staff, admins] = await Promise.all([
    prisma.systemUser.findMany({ where: { role: "FA_STAFF" }, orderBy: { createdAt: "asc" } }),
    prisma.systemUser.findMany({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true, email: true } }),
  ]);
  const loginPath = faLoginPath();

  return (
    <>
      <PageHeader title="ผู้ใช้งาน" description="เจ้าหน้าที่เว็บ FA Thailand แก้ได้ทุกหัวข้อของหลังบ้านนี้ ยกเว้นหน้าผู้ใช้งาน — และเข้าระบบจัดการฝ่ายเทคนิคไม่ได้" />

      <div className="space-y-8">
        <Panel title="ลิงก์เข้าสู่ระบบ" description="ส่งลิงก์นี้ให้เจ้าหน้าที่ — ไม่มีลิงก์ไปหน้านี้จากที่ไหนในเว็บ">
          <div className="flex flex-wrap items-center gap-3">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">{loginPath}</code>
            <CopyLinkButton path={loginPath} label="คัดลอกลิงก์" className={btn.secondary} />
          </div>
        </Panel>

        <Panel title="เพิ่มเจ้าหน้าที่">
          <ResultForm action={createFaStaff} resetOnSuccess className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">อีเมล</span>
              <input name="email" type="email" required className={inputCls} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">รหัสผ่าน (อย่างน้อย 8 ตัว)</span>
              <input name="password" type="text" minLength={8} required autoComplete="new-password" className={inputCls} />
            </label>
            <button className={btn.primary}>
              <UserPlus className="h-4 w-4" />
              เพิ่มบัญชี
            </button>
          </ResultForm>
        </Panel>

        <Panel title={`เจ้าหน้าที่เว็บ FA Thailand (${staff.length})`} flush>
          {staff.length === 0 ? (
            <div className="p-6">
              <EmptyBox title="ยังไม่มีบัญชีเจ้าหน้าที่">ผู้ดูแลระบบ ({admins.map((a) => a.email).join(", ")}) เข้าหลังบ้านนี้ได้อยู่แล้ว</EmptyBox>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {staff.map((u) => (
                <li key={u.id} className="flex flex-col gap-3 px-6 py-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
                      {u.email}
                      {!u.isActive && <Chip tone="bad">ระงับอยู่</Chip>}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">เข้าล่าสุด {when(u.lastLoginAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    <ResultForm action={resetFaStaffPassword} quiet resetOnSuccess className="flex items-center gap-1">
                      <input type="hidden" name="id" value={u.id} />
                      <input name="password" type="text" minLength={8} required placeholder="รหัสผ่านใหม่" autoComplete="new-password" className={`${inputSmCls} w-36`} />
                      <button className={btn.small}>
                        <KeyRound className="h-3.5 w-3.5" />
                        ตั้งรหัสใหม่
                      </button>
                    </ResultForm>
                    <ResultForm action={toggleFaStaff} quiet>
                      <input type="hidden" name="id" value={u.id} />
                      <button className={btn.small}>
                        <Power className="h-3.5 w-3.5" />
                        {u.isActive ? "ระงับ" : "เปิดใช้"}
                      </button>
                    </ResultForm>
                    <ResultForm action={deleteFaStaff} quiet>
                      <input type="hidden" name="id" value={u.id} />
                      <ConfirmSubmit message={`ลบบัญชี ${u.email}?`} className={btn.smallDanger} ariaLabel={`ลบบัญชี ${u.email}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </ConfirmSubmit>
                    </ResultForm>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
