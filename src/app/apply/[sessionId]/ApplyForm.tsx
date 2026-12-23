"use client";

import { useActionState } from "react";
import { createAccountToApply, type ApplyState } from "./actions";
import { btn, inputCls } from "@/components/admin/ui";
import { ThaiDateSelect } from "@/components/ui/ThaiInputs";

const input = inputCls;

function F({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[15px] font-medium">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {hint && <span className="text-sm text-adm-faint">{hint}</span>}
    </label>
  );
}

// ขั้นที่ 1: สร้างบัญชี — ถ้าส่งไม่ผ่าน ค่าที่กรอกไว้ยังอยู่ครบ (ยกเว้นรหัสผ่าน)
export function AccountForm({ sessionId }: { sessionId: number }) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(createAccountToApply, null);
  const v = state?.values ?? {};

  return (
    // key เปลี่ยนทุกครั้งที่มีผลตอบกลับ ให้ฟอร์มสร้างใหม่ด้วยค่าที่กรอกไว้ (React ล้างฟอร์มหลังส่งเสมอ)
    <form key={JSON.stringify(state)} action={action} className="space-y-6">
      <input type="hidden" name="sessionId" value={sessionId} />
      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3.5 text-[15px] font-medium text-red-800">
          {state.error}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <F label="ชื่อ (ไทย)" required>
          <input name="nameTh" required placeholder="สมชาย" defaultValue={v.nameTh} className={input} />
        </F>
        <F label="นามสกุล (ไทย)" required>
          <input name="surnameTh" required placeholder="ใจดี" defaultValue={v.surnameTh} className={input} />
        </F>
        <F label="เลขบัตรประชาชน" required hint="ถ้าเคยมีประวัติ ระบบจะดึงใบอนุญาตเดิมมาให้">
          <input name="idNumber" required inputMode="numeric" maxLength={17} placeholder="13 หลัก" defaultValue={v.idNumber} className={input} />
        </F>
        <F label="วันเกิด" required>
          <ThaiDateSelect name="dob" required defaultValue={v.dob} selectClassName={`${input} px-2.5!`} />
        </F>
        <F label="เบอร์โทรศัพท์" required>
          <input name="telNo" type="tel" required placeholder="08x-xxx-xxxx" defaultValue={v.telNo} className={input} />
        </F>
        <F label="อีเมล" required hint="ใช้เข้าสู่ระบบและรับผลการสมัคร">
          <input name="email" type="email" required placeholder="coach@example.com" defaultValue={v.email} className={input} />
        </F>
        <F label="รหัสผ่าน" required hint="อย่างน้อย 8 ตัวอักษร">
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
        </F>
      </div>
      <button type="submit" disabled={pending} className={`${btn.primary} w-full sm:w-auto`}>
        {pending ? "กำลังสร้างบัญชี..." : "สร้างบัญชีและกรอกข้อมูลต่อ"}
      </button>
    </form>
  );
}
