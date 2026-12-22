import { redirect } from "next/navigation";
import { KeyRound, Power, Trash2, UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireFaUser } from "@/lib/auth";
import { Chip, PageHeader, Panel, btn, inputCls, inputSmCls, labelCls } from "@/components/fa-admin/ui";
import { ResultForm } from "@/components/ui/ResultForm";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { createFaStaff, deleteFaStaff, resetFaStaffPassword, toggleFaStaff } from "../../actions";

export const metadata = { title: "บัญชีเจ้าหน้าที่" };

const when = (d: Date) => d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });

// บัญชีเจ้าหน้าที่เว็บ FA Thailand (FA_STAFF) — เฉพาะผู้ดูแลระบบ · บัญชีเหล่านี้เข้าได้เฉพาะหลังบ้านเว็บ FA Thailand ไม่เห็นระบบฝ่ายเทคนิค
export default async function FaUsersPage() {
  const me = await requireFaUser();
  if (me.role !== "ADMIN") redirect("/fa-admin");
  const [staff, admins] = await Promise.all([
    prisma.systemUser.findMany({ where: { role: "FA_STAFF" }, orderBy: { createdAt: "asc" } }),
    prisma.systemUser.findMany({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true, email: true } }),
  ]);
  const loginPath = "/fa-admin/login";

  return (
    <>
      <PageHeader
        title="บัญชีเจ้าหน้าที่"
        description="ใช้ได้ทุกเมนูของเว็บ FA Thailand ยกเว้นหน้านี้ และเข้าระบบฝ่ายเทคนิคไม่ได้"
        actions={<CopyLinkButton path={loginPath} label="คัดลอกลิงก์เข้าสู่ระบบ" className={btn.secondary} />}
      />

      <div className="space-y-6">
        <Panel title="เพิ่มเจ้าหน้าที่" description="ส่งลิงก์เข้าสู่ระบบ อีเมล และรหัสผ่านนี้ให้เจ้าหน้าที่">
          <ResultForm action={createFaStaff} resetOnSuccess className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="flex flex-col gap-1.5">
              <span className={labelCls}>อีเมล</span>
              <input name="email" type="email" required className={inputCls} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={labelCls}>รหัสผ่าน (อย่างน้อย 8 ตัว)</span>
              <input name="password" type="text" minLength={8} required autoComplete="new-password" className={inputCls} />
            </label>
            <button className={btn.primary}>
              <UserPlus className="h-4.5 w-4.5" />
              เพิ่มบัญชี
            </button>
          </ResultForm>
        </Panel>

        <Panel title={`เจ้าหน้าที่ ${staff.length} คน`} flush>
          {staff.length === 0 ? (
            <p className="px-6 pb-5 text-[15px] text-adm-soft">ยังไม่มีบัญชีเจ้าหน้าที่ ผู้ดูแลระบบ ({admins.map((a) => a.email).join(", ")}) เข้าหลังบ้านนี้ได้อยู่แล้ว</p>
          ) : (
            <ul>
              {staff.map((u) => (
                <li key={u.id} className="flex flex-col gap-3 px-6 py-3.5 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-base font-medium">
                      {u.email}
                      {!u.isActive && <Chip tone="bad">ระงับอยู่</Chip>}
                    </p>
                    <p className="text-sm text-adm-soft">{u.lastLoginAt ? `เข้าล่าสุด ${when(u.lastLoginAt)}` : "ยังไม่เคยเข้า"}</p>
                  </div>
                  <div className="flex flex-wrap items-start gap-2">
                    <ResultForm action={resetFaStaffPassword} quiet resetOnSuccess className="flex items-center gap-2">
                      <input type="hidden" name="id" value={u.id} />
                      <input name="password" type="text" minLength={8} required placeholder="รหัสผ่านใหม่" aria-label={`รหัสผ่านใหม่ของ ${u.email}`} autoComplete="new-password" className={`${inputSmCls} max-w-40`} />
                      <button className={`${btn.small} h-10`}>
                        <KeyRound className="h-4 w-4" />
                        ตั้งรหัสใหม่
                      </button>
                    </ResultForm>
                    <ResultForm action={toggleFaStaff} quiet>
                      <input type="hidden" name="id" value={u.id} />
                      <button className={`${btn.small} h-10`}>
                        <Power className="h-4 w-4" />
                        {u.isActive ? "ระงับ" : "เปิดใช้"}
                      </button>
                    </ResultForm>
                    <ResultForm action={deleteFaStaff} quiet>
                      <input type="hidden" name="id" value={u.id} />
                      <ConfirmSubmit message={`ลบบัญชี ${u.email}?`} className={`${btn.smallDanger} h-10`} ariaLabel={`ลบบัญชี ${u.email}`}>
                        <Trash2 className="h-4 w-4" />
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
