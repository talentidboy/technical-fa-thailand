"use client";

import { useState, useTransition } from "react";
import { Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { issueInstructorAccount, setInstructorAccountActive, type AccountResult } from "@/app/(admin)/instructors/actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { btn, inputCls } from "@/components/admin/ui";

// บัญชีเข้าสู่ระบบของวิทยากร (พอร์ทัล /instructor) — แอดมินสร้าง/ตั้งรหัสใหม่ แล้วคัดลอกข้อความไปส่งให้วิทยากร
// รหัสผ่านเก็บแบบเข้ารหัส ดูย้อนหลังไม่ได้ จึงแสดงครั้งเดียวตอนสร้าง/ตั้งใหม่
export function InstructorAccountPanel({
  instructorId,
  defaultEmail,
  account,
  loginUrl,
}: {
  instructorId: number;
  defaultEmail: string | null;
  account: { email: string; isActive: boolean; lastLoginAt: string | null } | null;
  loginUrl: string;
}) {
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [result, setResult] = useState<AccountResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const issue = () =>
    start(async () => {
      setCopied(false);
      setResult(await issueInstructorAccount(instructorId, email));
    });

  const message = result?.ok
    ? `บัญชีวิทยากร ศูนย์อบรมผู้ฝึกสอน FA Thailand\nเข้าสู่ระบบ: ${loginUrl}\nอีเมล: ${result.email}\nรหัสผ่าน: ${result.password}\n(ลงชื่อรุ่นอบรมที่สนใจสอนได้ในระบบ)`
    : "";

  return (
    <div className="space-y-4">
      {account ? (
        <dl className="grid grid-cols-[7rem_1fr] gap-y-2 text-sm">
          <dt className="text-slate-500">อีเมลเข้าระบบ</dt>
          <dd className="font-medium text-slate-900">{account.email}</dd>
          <dt className="text-slate-500">สถานะ</dt>
          <dd className={account.isActive ? "text-emerald-700" : "text-red-600"}>{account.isActive ? "ใช้งานได้" : "ระงับอยู่"}</dd>
          <dt className="text-slate-500">เข้าใช้ล่าสุด</dt>
          <dd className="text-slate-700">{account.lastLoginAt ?? "ยังไม่เคยเข้า"}</dd>
        </dl>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-500">ยังไม่มีบัญชี — สร้างแล้ววิทยากรเข้าไปลงชื่อรุ่นที่สนใจสอนได้เอง</p>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-700">อีเมลที่ใช้เข้าสู่ระบบ</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className={inputCls} placeholder="name@example.com" />
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={issue} disabled={pending} className={account ? btn.secondary : btn.primary}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          {account ? "ตั้งรหัสผ่านใหม่" : "สร้างบัญชี"}
        </button>
        {account && (
          <ResultForm action={setInstructorAccountActive} quiet>
            <input type="hidden" name="id" value={instructorId} />
            <input type="hidden" name="active" value={account.isActive ? "0" : "1"} />
            <button className={account.isActive ? btn.danger : btn.secondary}>{account.isActive ? "ระงับบัญชี" : "เปิดบัญชีอีกครั้ง"}</button>
          </ResultForm>
        )}
      </div>

      {result && !result.ok && <p className="text-sm text-red-600">{result.error}</p>}
      {result?.ok && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
          <p className="text-sm font-semibold text-emerald-800">คัดลอกข้อความนี้ส่งให้วิทยากร — รหัสผ่านจะไม่แสดงอีก</p>
          <pre className="mt-2 whitespace-pre-wrap break-all font-mono text-[13px] leading-relaxed text-slate-800">{message}</pre>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(message);
              } catch {
                window.prompt("คัดลอกข้อความนี้", message);
              }
              setCopied(true);
            }}
            className={`${btn.small} mt-3`}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "คัดลอกแล้ว" : "คัดลอกข้อความ"}
          </button>
        </div>
      )}
    </div>
  );
}
