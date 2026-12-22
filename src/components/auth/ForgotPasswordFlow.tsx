"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { saveNewPassword, sendResetCode, verifyResetCode } from "@/app/forgot-password/actions";
import type { ResetAudience, ResetState } from "@/lib/auth/password-reset";

const input = "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 focus:border-[#04223a] focus:outline-none focus:ring-3 focus:ring-[#04223a]/10";
const primary = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#04223a] text-base font-semibold text-white hover:bg-[#0a3350] disabled:opacity-60";
const label = "mb-1.5 block text-sm font-semibold text-slate-700";
const STEPS = ["account", "code", "password"] as const;
const RESEND_SECONDS = 60;

type Props = { who: ResetAudience; staffKey?: string; title: string; loginHref: string; username: boolean; initial: ResetState };

// ลืมรหัสผ่าน 3 ขั้น: บัญชี → รหัส OTP จากอีเมล → รหัสผ่านใหม่
export function ForgotPasswordFlow({ who, staffKey, title, loginHref, username, initial }: Props) {
  const [state, dispatch, pending] = useActionState(async (prev: ResetState, fd: FormData): Promise<ResetState> => {
    const intent = fd.get("intent");
    if (intent === "restart") return { step: "account", identifier: prev.identifier };
    if (intent === "code") return verifyResetCode(prev, fd);
    if (intent === "password") return saveNewPassword(prev, fd);
    const res = await sendResetCode(who, staffKey ?? null, prev, fd);
    // ขอรหัสซ้ำแล้วติดเวลา → อยู่หน้าใส่รหัสต่อ (รหัสเดิมยังใช้ได้)
    if (intent === "resend") return res.step === "code" ? { ...res, notice: "ส่งรหัสใหม่แล้ว ใช้รหัสจากอีเมลฉบับล่าสุด" } : { ...res, step: "code" };
    return res;
  }, initial);
  const at = STEPS.indexOf(state.step as (typeof STEPS)[number]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  const send = (intent: string) => {
    const fd = new FormData();
    fd.set("intent", intent);
    fd.set("identifier", state.identifier ?? "");
    startTransition(() => dispatch(fd));
  };

  return (
    <div className="flex min-h-svh justify-center bg-slate-50 px-4 py-10 text-slate-900 sm:items-center">
      <main className="w-full max-w-md">
        <Link href={loginHref} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          กลับหน้าเข้าสู่ระบบ
        </Link>
        <div className="mt-2 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <BrandLogo tone="navy" className="h-10" />
          <p className="mt-6 text-sm text-slate-500">{title}</p>
          <h1 className="normal-case mt-1 text-2xl font-semibold">
            {state.step === "account" ? "ลืมรหัสผ่าน" : state.step === "code" ? "ใส่รหัสจากอีเมล" : state.step === "password" ? "ตั้งรหัสผ่านใหม่" : "เปลี่ยนรหัสผ่านแล้ว"}
          </h1>
          {at >= 0 && <p className="mt-1 text-sm text-slate-500">ขั้นที่ {at + 1} จาก 3</p>}

          {state.error && (
            <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              {state.error}
            </p>
          )}
          {state.notice && (
            <p role="status" className="mt-5 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none" />
              {state.notice}
            </p>
          )}

          {state.step === "account" && (
            <form onSubmit={submit} className="mt-6 space-y-5">
              <input type="hidden" name="intent" value="account" />
              <label className="block">
                <span className={label}>{username ? "อีเมล หรือ Username" : "อีเมล"}</span>
                <input name="identifier" type={username ? "text" : "email"} defaultValue={state.identifier} required maxLength={200} autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false} className={input} />
              </label>
              <p className="text-sm leading-relaxed text-slate-600">เราจะส่งรหัส 6 หลักไปที่อีเมลของบัญชีนี้</p>
              <Submit pending={pending} text="ส่งรหัส" />
            </form>
          )}

          {state.step === "code" && (
            <>
              <p className="mt-5 text-sm leading-relaxed text-slate-600">
                ถ้าบัญชี <b className="break-all font-semibold text-slate-900">{state.identifier}</b> มีอีเมลในระบบ จะได้รับรหัสภายใน 1–2 นาที รหัสใช้ได้ 10 นาที
              </p>
              <form onSubmit={submit} className="mt-6 space-y-5">
                <input type="hidden" name="intent" value="code" />
                <label className="block">
                  <span className={label}>รหัส 6 หลัก</span>
                  <input name="code" inputMode="numeric" autoComplete="one-time-code" required autoFocus maxLength={12} className={`${input} h-14 text-center text-2xl font-semibold tabular-nums tracking-[0.35em]`} />
                </label>
                <Submit pending={pending} text="ยืนยันรหัส" />
              </form>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 text-sm">
                <Resend key={state.notice ? "again" : "first"} pending={pending} onResend={() => send("resend")} />
                <button type="button" disabled={pending} onClick={() => send("restart")} className="min-h-10 text-slate-600 underline underline-offset-4 hover:text-slate-900">
                  เปลี่ยนบัญชี
                </button>
              </div>
            </>
          )}

          {state.step === "password" && <NewPassword identifier={state.identifier} onSubmit={submit} pending={pending} />}

          {state.step === "done" && (
            <>
              <p role="status" className="mt-5 flex items-start gap-2 text-sm leading-relaxed text-slate-600">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none text-emerald-600" />
                ใช้รหัสผ่านใหม่เข้าสู่ระบบได้เลย เครื่องอื่นที่เคยเข้าสู่ระบบไว้ต้องเข้าใหม่
              </p>
              <Link href={loginHref} className={`${primary} mt-6`}>
                เข้าสู่ระบบ
              </Link>
            </>
          )}
        </div>
        {at >= 0 && at < 2 && (
          <p className="mt-5 text-center text-sm leading-relaxed text-slate-500">
            ไม่ได้รับอีเมล ให้ดูในโฟลเดอร์อีเมลขยะ
            <br />
            ถ้ายังไม่พบ หรือไม่มีอีเมลในระบบ ติดต่อ{" "}
            <a href="mailto:technical@fathailand.org" className="font-medium text-slate-700 underline underline-offset-4">
              technical@fathailand.org
            </a>
          </p>
        )}
      </main>
    </div>
  );
}

function Submit({ pending, text }: { pending: boolean; text: string }) {
  return (
    <button type="submit" disabled={pending} className={primary}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {text}
    </button>
  );
}

function Resend({ pending, onResend }: { pending: boolean; onResend: () => void }) {
  const [left, setLeft] = useState(RESEND_SECONDS);
  useEffect(() => {
    const until = Date.now() + RESEND_SECONDS * 1000;
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <button type="button" disabled={pending || left > 0} onClick={onResend} className="min-h-10 font-semibold text-[#04223a] disabled:font-normal disabled:text-slate-500">
      {left > 0 ? `ส่งรหัสอีกครั้งได้ใน ${left} วินาที` : "ส่งรหัสอีกครั้ง"}
    </button>
  );
}

function NewPassword({ identifier, onSubmit, pending }: { identifier?: string; onSubmit: (e: React.FormEvent<HTMLFormElement>) => void; pending: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-5">
      <input type="hidden" name="intent" value="password" />
      {/* ให้ตัวจัดการรหัสผ่านของเบราว์เซอร์จำรหัสใหม่ถูกบัญชี */}
      <input type="text" name="username" autoComplete="username" defaultValue={identifier} hidden readOnly />
      <label className="block">
        <span className={label}>รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</span>
        <input name="newPassword" type={show ? "text" : "password"} required minLength={8} autoFocus autoComplete="new-password" className={input} />
      </label>
      <label className="block">
        <span className={label}>ใส่รหัสผ่านใหม่อีกครั้ง</span>
        <input name="confirmPassword" type={show ? "text" : "password"} required minLength={8} autoComplete="new-password" className={input} />
      </label>
      <button type="button" onClick={() => setShow((v) => !v)} aria-pressed={show} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        {show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
      </button>
      <Submit pending={pending} text="บันทึกรหัสผ่านใหม่" />
    </form>
  );
}
