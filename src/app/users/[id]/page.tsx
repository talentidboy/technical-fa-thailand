import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { KeyRound, Power, Save, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { parseId } from "@/lib/route-id";
import { getCurrentUser } from "@/lib/auth";
import { STAFF_ROLES } from "@/lib/auth/permissions";
import { staffLoginPath } from "@/lib/auth/staff-login";
import { AUDIT_ACTIONS } from "@/lib/audit-actions";
import { PageHeader, Panel, btn, inputCls } from "@/components/admin/ui";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { ResultForm } from "@/components/ui/ResultForm";
import { deleteUser, resetUserPassword, toggleUser, updateUser } from "../actions";
import { UserFields } from "../UserFields";

export const metadata: Metadata = { title: "แก้ไขผู้ใช้งาน" };

const when = (d: Date) => d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (me?.role !== "ADMIN") redirect("/admin");
  const id = parseId((await params).id);
  if (!id) notFound();
  const user = await prisma.systemUser.findFirst({
    where: { id, role: { in: Object.keys(STAFF_ROLES) } },
    select: { id: true, email: true, name: true, role: true, permissions: true, isActive: true, lastLoginAt: true, createdAt: true },
  });
  if (!user) notFound();
  const logs = await prisma.auditLog.findMany({ where: { actorEmail: user.email }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, createdAt: true, action: true, summary: true } });
  const self = user.id === me.id;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-8">
      <PageHeader
        title={user.name || user.email}
        description={`${user.isActive ? "ใช้งานได้" : "ระงับอยู่"} · ${user.lastLoginAt ? `เข้าล่าสุด ${when(user.lastLoginAt)}` : "ยังไม่เคยเข้า"} · สร้างเมื่อ ${when(user.createdAt)}`}
        back={{ href: "/users", label: "ผู้ใช้งานระบบ" }}
        actions={<CopyLinkButton path={user.role === "FA_STAFF" ? "/fa-admin/login" : staffLoginPath()} label="คัดลอกลิงก์เข้าสู่ระบบ" />}
      />

      <Panel title="ข้อมูลและสิทธิ์" description="บันทึกแล้วมีผลทันที เจ้าหน้าที่ไม่ต้องเข้าสู่ระบบใหม่">
        <ResultForm action={updateUser}>
          <input type="hidden" name="id" value={user.id} />
          <UserFields user={user} />
          <button type="submit" className={`${btn.primary} mt-8`}>
            <Save className="h-4 w-4" />
            บันทึก
          </button>
        </ResultForm>
      </Panel>

      {self ? (
        <p className="text-sm text-slate-600">นี่คือบัญชีของคุณ จึงระงับ ลบ หรือลดสิทธิ์จากหน้านี้ไม่ได้ เปลี่ยนรหัสผ่านได้ที่หน้าตั้งค่าบัญชี</p>
      ) : (
        <Panel title="รหัสผ่านและการใช้งานบัญชี">
          <ResultForm action={resetUserPassword} resetOnSuccess>
            <input type="hidden" name="id" value={user.id} />
            <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium text-slate-700">
              รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)
            </label>
            <div className="flex max-w-lg flex-wrap gap-2">
              <input id="new-password" name="password" type="text" required minLength={8} autoComplete="new-password" className={`${inputCls} min-w-48 flex-1`} />
              <button type="submit" className={btn.secondary}>
                <KeyRound className="h-4 w-4" />
                ตั้งรหัสผ่านใหม่
              </button>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">ทุกเครื่องที่เข้าสู่ระบบด้วยบัญชีนี้จะออกจากระบบ</p>
          </ResultForm>
          <div className="mt-6 flex flex-wrap items-start gap-2 border-t border-slate-100 pt-6">
            <ResultForm action={toggleUser} quiet>
              <input type="hidden" name="id" value={user.id} />
              <ConfirmSubmit message={user.isActive ? `ระงับบัญชี ${user.email}? จะออกจากระบบทันทีและเข้าไม่ได้จนกว่าจะเปิดใช้` : `เปิดใช้บัญชี ${user.email} อีกครั้ง?`} className={btn.secondary}>
                <Power className="h-4 w-4" />
                {user.isActive ? "ระงับบัญชี" : "เปิดใช้บัญชี"}
              </ConfirmSubmit>
            </ResultForm>
            <ResultForm action={deleteUser} quiet>
              <input type="hidden" name="id" value={user.id} />
              <ConfirmSubmit message={`ลบบัญชี ${user.email} ถาวร?`} className={btn.danger}>
                <Trash2 className="h-4 w-4" />
                ลบบัญชี
              </ConfirmSubmit>
            </ResultForm>
          </div>
        </Panel>
      )}

      <Panel title="การแก้ไขล่าสุดของบัญชีนี้" flush>
        {logs.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-600">ยังไม่มีรายการ</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-6 py-3 text-sm">
                <span className="w-40 flex-none text-xs text-slate-600">{when(l.createdAt)}</span>
                <span className="min-w-0 flex-1 text-slate-800">
                  <span className="font-medium">{AUDIT_ACTIONS[l.action]?.label ?? l.action}</span> {l.summary}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
