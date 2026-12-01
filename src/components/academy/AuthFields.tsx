"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff, Loader2, Lock, LogIn } from "lucide-react";
import { authInputClass } from "./AcademyShell";

export function PasswordInput({ name, autoComplete }: { name: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Lock className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
      <input name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} className={`${authInputClass} pr-12`} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
        aria-pressed={show}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
      >
        {show ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
      </button>
    </div>
  );
}

// tone = สีปุ่ม (ค่าเริ่มต้นของ Academy Licensing) — หน้าอื่นส่งสีของตัวเองมาแทนได้
export function LoginSubmit({ tone = "bg-linear-to-r from-indigo-700 to-indigo-900 shadow-lg shadow-indigo-900/20 hover:brightness-110" }: { tone?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white transition disabled:opacity-70 ${tone}`}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
      {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
    </button>
  );
}

// ลืมรหัสผ่าน — ยังไม่มีระบบรีเซ็ตเอง เจ้าหน้าที่ตั้งรหัสใหม่ให้ (บอกช่องทางติดต่อให้ชัด ไม่ให้ผู้ใช้ติดอยู่หน้าเข้าสู่ระบบ)
export function ForgotPassword({ who }: { who: string }) {
  return (
    <details className="group mt-4 text-sm">
      <summary className="ml-auto flex min-h-10 w-fit cursor-pointer list-none items-center font-semibold text-indigo-600 hover:text-indigo-800">ลืมรหัสผ่าน?</summary>
      <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
        อีเมลถึงฝ่ายเทคนิคของสมาคมฯ ที่{" "}
        <a href="mailto:technical@fathailand.org" className="font-semibold text-indigo-700 underline">
          technical@fathailand.org
        </a>{" "}
        แจ้ง{who} — เจ้าหน้าที่จะตั้งรหัสผ่านใหม่ให้
      </p>
    </details>
  );
}
