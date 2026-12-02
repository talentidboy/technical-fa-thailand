import { MEMBER_STATUS } from "@/lib/academy/portal";
import { thaiDate } from "@/lib/academy";
import { ResultForm } from "@/components/ui/ResultForm";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { Card, Empty, btn } from "@/components/academy/ManageUi";
import { fieldClass } from "@/components/academy/AcademyShell";
import { Disclosure } from "@/components/academy/Disclosure";
import { createAcademyAccount, decideMember, deleteAcademyAccount, resetAcademyPassword, toggleAcademyAccount } from "@/app/academies/manage/review-actions";
import { Ban, Check, Inbox, KeyRound, Phone, Plus, ShieldCheck, Trash2, UserCheck, UserPlus, X } from "lucide-react";

type Member = {
  id: number;
  name: string;
  position: string | null;
  phone: string | null;
  note: string | null;
  status: string;
  createdAt: Date;
  user: { email: string; isActive: boolean; lastLoginAt: Date | null };
};

const REJECT_REASONS = ["ไม่ใช่ผู้ดูแลของอคาเดมีนี้", "ติดต่อยืนยันตัวตนไม่ได้", "อคาเดมีมีผู้ดูแลอยู่แล้ว", "ข้อมูลไม่ครบ กรุณาสมัครใหม่"];

// บัญชีผู้ดูแลของอคาเดมีหนึ่งแห่ง (แท็บในหน้ารายละเอียดอคาเดมี): คำขอสิทธิ์ที่รออนุมัติ → บัญชีทั้งหมด → สร้างบัญชีให้อคาเดมีนี้
export function AcademyAccounts({
  academy,
  members,
  isAdmin,
}: {
  academy: { id: number; nameEn: string; contactName: string | null; phone: string | null; email: string | null };
  members: Member[];
  isAdmin: boolean;
}) {
  const pending = members.filter((m) => m.status === "PENDING");
  const decided = members.filter((m) => m.status !== "PENDING");
  const managers = members.filter((m) => m.status === "APPROVED");
  const contact = [academy.contactName, academy.phone, academy.email].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <Card title={`คำขอสิทธิ์ดูแล — รอตรวจสอบ (${pending.length})`} icon={Inbox} tone="amber" flush>
          <ul className="divide-y divide-slate-100">
            {pending.map((m) => (
              <li key={m.id} className="grid gap-4 px-5 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_16rem]">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">ผู้ขอสิทธิ์</p>
                  <p className="mt-0.5 font-bold text-[#0b1220]">
                    {m.name}
                    {m.position && <span className="font-normal text-slate-500"> · {m.position}</span>}
                  </p>
                  <p className="text-sm text-slate-600">
                    {m.user.email}
                    {m.phone && ` · ${m.phone}`}
                  </p>
                  {m.note && <p className="mt-2 whitespace-pre-line rounded-xl bg-[#f4f8fc] px-3 py-2 text-sm text-slate-700">“{m.note}”</p>}
                  <p className="mt-1.5 text-xs text-slate-400">ส่งคำขอ {thaiDate(m.createdAt)}</p>
                </div>

                <div className="min-w-0 rounded-2xl bg-[#f4f8fc] p-4">
                  <p className="text-xs font-semibold text-slate-500">ตรวจสอบก่อนอนุมัติ</p>
                  {contact ? (
                    <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-700">
                      <Phone className="mt-0.5 h-3.5 w-3.5 flex-none text-[#1e96dc]" />
                      <span>
                        ติดต่อในทะเบียน: {contact}
                        <span className="block text-xs text-slate-500">โทรยืนยันกับผู้ติดต่อนี้ได้ว่าผู้ขอเป็นผู้ดูแลจริง</span>
                      </span>
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm text-slate-500">ไม่มีข้อมูลติดต่อในทะเบียน</p>
                  )}
                  <p className={`mt-2 text-xs ${managers.length ? "font-semibold text-amber-800" : "text-slate-500"}`}>
                    {managers.length ? `มีผู้ดูแลแล้ว ${managers.length} คน: ${managers.map((x) => x.user.email).join(", ")}` : "ยังไม่มีผู้ดูแลในระบบ"}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <ResultForm action={decideMember} quiet>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="decision" value="APPROVE" />
                    <button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-sm font-bold text-white hover:bg-emerald-700">
                      <Check className="h-4 w-4" />
                      อนุมัติสิทธิ์
                    </button>
                  </ResultForm>
                  <details className="rounded-xl bg-white ring-1 ring-red-200 open:bg-red-50">
                    <summary className="cursor-pointer px-3 py-2 text-center text-sm font-bold text-red-600">ไม่อนุมัติ</summary>
                    <ResultForm action={decideMember} className="space-y-2 px-3 pb-3">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="decision" value="REJECT" />
                      <select name="note" defaultValue="" className={`${fieldClass} py-2`} aria-label="เหตุผลสำเร็จรูป" required>
                        <option value="" disabled>
                          เลือกเหตุผล
                        </option>
                        {REJECT_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 text-sm font-bold text-white hover:bg-red-700">
                        <X className="h-4 w-4" />
                        ยืนยันไม่อนุมัติ
                      </button>
                    </ResultForm>
                    <ResultForm action={decideMember} className="space-y-2 border-t border-red-100 px-3 py-3">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="decision" value="REJECT" />
                      <textarea name="note" rows={2} required placeholder="หรือเขียนเหตุผลเอง (ผู้สมัครจะเห็นข้อความนี้)" className={`${fieldClass} py-2`} />
                      <button type="submit" className={`${btn.danger} w-full`}>
                        ไม่อนุมัติพร้อมเหตุผลนี้
                      </button>
                    </ResultForm>
                  </details>
                  {isAdmin && <DeleteAccount id={m.id} email={m.user.email} label="ลบคำขอและบัญชีนี้" />}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title={`บัญชีผู้ดูแล (${decided.length})`} icon={UserCheck} tone="emerald" flush>
        {decided.length === 0 ? (
          <Empty>ยังไม่มีบัญชีผู้ดูแล — สร้างบัญชีให้อคาเดมีได้ด้านล่าง หรือให้อคาเดมีสมัครเองที่หน้าสมัครของพอร์ทัล</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {decided.map((m) => {
              const status = MEMBER_STATUS[m.status];
              return (
                <li key={m.id} className={`flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6 ${m.user.isActive ? "" : "bg-slate-50"}`}>
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#e6f3fc] text-sm font-bold uppercase text-[#0b6cb0]">{m.user.email.charAt(0)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 font-semibold text-[#0b1220]">
                      {m.name}
                      {m.position && <span className="font-normal text-slate-500">· {m.position}</span>}
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${status?.tone ?? ""}`}>{status?.label ?? m.status}</span>
                      {!m.user.isActive && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600">ระงับ</span>}
                    </p>
                    <p className="truncate text-sm text-slate-600">
                      {m.user.email}
                      {m.phone && ` · ${m.phone}`}
                    </p>
                    <p className="text-xs text-slate-400">{m.user.lastLoginAt ? `เข้าใช้ล่าสุด ${thaiDate(m.user.lastLoginAt)}` : "ยังไม่เคยเข้าใช้"}</p>
                    {m.status === "REJECTED" && m.note && <p className="text-xs text-red-600">เหตุผลที่ไม่อนุมัติ: {m.note}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {m.status === "REJECTED" && (
                      <ResultForm action={decideMember} quiet>
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="decision" value="APPROVE" />
                        <ConfirmSubmit
                          message={`เปลี่ยนเป็นอนุมัติสิทธิ์ดูแล ${academy.nameEn} ให้ ${m.user.email} ใช่ไหม?`}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          เปลี่ยนเป็นอนุมัติ
                        </ConfirmSubmit>
                      </ResultForm>
                    )}
                    <details className="relative">
                      <summary className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-[#f4f8fc]">
                        <KeyRound className="h-3.5 w-3.5" />
                        ตั้งรหัสผ่านใหม่
                      </summary>
                      <ResultForm action={resetAcademyPassword} resetOnSuccess successText="ตั้งรหัสผ่านใหม่แล้ว" className="absolute right-0 z-10 mt-1 w-64 space-y-2 rounded-2xl bg-white p-3 shadow-lg ring-1 ring-slate-200">
                        <input type="hidden" name="id" value={m.id} />
                        <input name="password" type="text" required minLength={8} autoComplete="off" placeholder="รหัสผ่านใหม่ (8 ตัวขึ้นไป)" aria-label={`รหัสผ่านใหม่ของ ${m.user.email}`} className={`${fieldClass} py-2`} />
                        <button type="submit" className={`${btn.primary} w-full text-xs`}>
                          บันทึกรหัสผ่าน (ออกจากระบบทุกเครื่อง)
                        </button>
                      </ResultForm>
                    </details>
                    <ResultForm action={toggleAcademyAccount} quiet>
                      <input type="hidden" name="id" value={m.id} />
                      {m.user.isActive ? (
                        <ConfirmSubmit
                          message={`ระงับบัญชี ${m.user.email} ใช่ไหม? (เข้าสู่ระบบไม่ได้จนกว่าจะเปิดใช้)`}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200 hover:bg-amber-50"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          ระงับ
                        </ConfirmSubmit>
                      ) : (
                        <button type="submit" className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          เปิดใช้
                        </button>
                      )}
                    </ResultForm>
                    {isAdmin && <DeleteAccount id={m.id} email={m.user.email} label="ลบบัญชี" />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Disclosure
        id="new-account"
        initiallyOpen={members.length === 0}
        className="scroll-mt-6 overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200"
        summaryClassName="flex cursor-pointer items-center gap-2.5 px-5 py-4 font-bold text-[#0b1220] hover:bg-[#f4f8fc] sm:px-6"
        summary={
          <>
            <span className="flex h-8 w-8 flex-none items-center justify-center rounded-xl bg-[#e6f3fc] text-[#0b6cb0]">
              <Plus className="h-4 w-4" />
            </span>
            สร้างบัญชีให้อคาเดมีนี้
          </>
        }
      >
        <ResultForm action={createAcademyAccount} resetOnSuccess successText="สร้างบัญชีแล้ว — แจ้งอีเมลและรหัสผ่านให้อคาเดมี" className="grid gap-4 border-t border-slate-100 p-5 sm:grid-cols-2 sm:p-6">
          <input type="hidden" name="academyId" value={academy.id} />
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            ชื่อผู้ดูแล *
            <input name="name" required className={fieldClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            เบอร์โทรศัพท์
            <input name="phone" type="tel" className={fieldClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            อีเมล (ใช้เข้าสู่ระบบ) *
            <input name="email" type="email" required autoComplete="off" className={fieldClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
            รหัสผ่านเริ่มต้น (อย่างน้อย 8 ตัวอักษร) *
            <input name="password" type="text" required minLength={8} autoComplete="off" className={fieldClass} />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className={btn.primary}>
              <UserPlus className="h-4 w-4" />
              สร้างบัญชี
            </button>
          </div>
        </ResultForm>
      </Disclosure>
      {!isAdmin && <p className="text-xs text-slate-400">การลบบัญชีทำได้เฉพาะผู้ดูแลระบบ — เจ้าหน้าที่ใช้ “ระงับ” แทนได้</p>}
    </div>
  );
}

// ลบบัญชีถาวร (ผู้ดูแลระบบเท่านั้น) — ข้อมูลอคาเดมีไม่หาย
function DeleteAccount({ id, email, label }: { id: number; email: string; label: string }) {
  return (
    <ResultForm action={deleteAcademyAccount} quiet>
      <input type="hidden" name="id" value={id} />
      <ConfirmSubmit
        message={`ลบบัญชี ${email} ถาวรใช่ไหม? เจ้าของบัญชีจะเข้าสู่ระบบไม่ได้อีก (ข้อมูลอคาเดมี ทีม และใบสมัครยังอยู่ครบ)`}
        ariaLabel={`ลบบัญชี ${email}`}
        className="inline-flex w-full items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-600 ring-1 ring-red-200 hover:bg-red-50"
      >
        <Trash2 className="h-3.5 w-3.5" />
        {label}
      </ConfirmSubmit>
    </ResultForm>
  );
}
