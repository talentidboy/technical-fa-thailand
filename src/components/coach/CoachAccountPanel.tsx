"use client";

import { useState, useTransition } from "react";
import {
  UserRound,
  Copy,
  Check,
  Shuffle,
  ShieldCheck,
  ShieldOff,
  Loader2,
  Pencil,
  RotateCcw,
  Mail,
  Trash2,
} from "lucide-react";
import { Chip, btn, inputCls } from "@/components/admin/ui";
import {
  createCoachLogin,
  resetCoachLogin,
  renameCoachLogin,
  toggleCoachLogin,
  emailCoachLogin,
  deleteCoachLogin,
  type AccountResult,
} from "@/app/(admin)/coaches/[id]/account-actions";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
function randomPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

const input = inputCls;

function CopyButton({ text, label = "คัดลอก" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          window.prompt("คัดลอกข้อความนี้", text);
        }
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
      className={`${btn.small} flex-none`}
    >
      {done ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
      {done ? "คัดลอกแล้ว" : label}
    </button>
  );
}

// บัญชีเข้าสู่ระบบ (Username / Password) ในหน้าประวัติโค้ชเลย — สร้าง, ตั้งรหัสใหม่, เปลี่ยนชื่อผู้ใช้, ระงับ
// รหัสผ่านเก็บแบบเข้ารหัส ดูย้อนหลังไม่ได้ จึงแสดงให้คัดลอกครั้งเดียวตอนตั้ง
export function CoachAccountPanel({
  coachId,
  coachName,
  account,
  suggestedUsername,
}: {
  coachId: number;
  coachName: string;
  account: { username: string; isActive: boolean; lastLogin: string | null } | null;
  suggestedUsername: string;
}) {
  const [username, setUsername] = useState(suggestedUsername);
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"view" | "reset" | "rename">("view");
  const [result, setResult] = useState<AccountResult | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<AccountResult>) =>
    startTransition(async () => {
      const res = await fn();
      setResult(res);
      if (res.ok) {
        setMode("view");
        setPassword("");
      }
    });

  const credentials = result?.ok && result.password ? { username: result.username!, password: result.password } : null;
  const loginUrl = typeof window === "undefined" ? "/coach-center/login" : `${window.location.origin}/coach-center/login`;

  const passwordField = (
    <div className="flex gap-2">
      <input
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="เว้นว่าง = ระบบสุ่มให้"
        autoComplete="off"
        className={input}
      />
      <button
        type="button"
        onClick={() => setPassword(randomPassword())}
        className={`${btn.small} flex-none`}
      >
        <Shuffle className="h-4 w-4" />
        สุ่ม
      </button>
    </div>
  );

  return (
    <div className="rounded-2xl bg-white shadow-adm">
      <div className="flex flex-wrap items-center gap-2 px-6 pb-3 pt-5">
        <h2 className="mr-auto text-[17px] font-semibold">บัญชีเข้าสู่ระบบ</h2>
        {account ? (
          <Chip tone={account.isActive ? "good" : "bad"}>{account.isActive ? "ใช้งานได้" : "ถูกระงับ"}</Chip>
        ) : (
          <Chip>ยังไม่มีบัญชี</Chip>
        )}
      </div>

      <div className="space-y-4 px-6 pb-6 pt-1">
        {result && !result.ok && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700 ring-1 ring-red-200">
            {result.error}
          </p>
        )}
        {result?.ok && !credentials && (
          <p className="rounded-lg bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 ring-1 ring-emerald-200">{result.message}</p>
        )}

        {/* แสดงรหัสผ่านครั้งเดียวหลังสร้าง/ตั้งใหม่ */}
        {credentials && (
          <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-900">{result?.ok && result.message} — คัดลอกส่งให้โค้ชได้เลย</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
              <dt className="text-emerald-800">Username</dt>
              <dd className="font-mono text-base font-bold text-adm-ink">{credentials.username}</dd>
              <dt className="text-emerald-800">Password</dt>
              <dd className="font-mono text-base font-bold text-adm-ink">{credentials.password}</dd>
            </dl>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CopyButton
                label="คัดลอกทั้งหมด"
                text={`บัญชีผู้ฝึกสอน FA Thailand — ${coachName}\nเข้าสู่ระบบ: ${loginUrl}\nUsername: ${credentials.username}\nPassword: ${credentials.password}`}
              />
              <span className="text-sm text-emerald-800">รหัสผ่านแสดงครั้งเดียว — ปิดหน้านี้แล้วต้องตั้งใหม่</span>
            </div>
          </div>
        )}

        {!account ? (
          <div className="space-y-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-adm-ink">Username (ชื่อผู้ใช้)</span>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="อีเมล, เลขบัตรประชาชน หรือเบอร์โทร"
                autoComplete="off"
                className={input}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-adm-ink">Password (รหัสผ่าน)</span>
              {passwordField}
            </label>
            <div>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => createCoachLogin(coachId, username, password))}
                className={btn.primary}
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserRound className="h-4 w-4" />}
                สร้างบัญชี
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-adm-soft">Username</p>
                <p className="break-all text-[15px] font-semibold">{account.username}</p>
              </div>
              <CopyButton text={account.username} />
            </div>
            <p className="text-sm text-adm-soft">{account.lastLogin ? `เข้าสู่ระบบล่าสุด ${account.lastLogin}` : "ยังไม่เคยเข้าสู่ระบบ"}</p>

            {mode === "reset" && (
              <div className="space-y-3 rounded-xl bg-adm-bg p-4">
                <p className="text-sm font-medium text-adm-ink">ตั้งรหัสผ่านใหม่ (อุปกรณ์ที่ล็อกอินค้างไว้จะถูกออกจากระบบ)</p>
                {passwordField}
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => resetCoachLogin(coachId, password))}
                    className={btn.smallPrimary}
                  >
                    {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                    บันทึกรหัสผ่านใหม่
                  </button>
                  <button type="button" onClick={() => setMode("view")} className="px-3 text-sm text-adm-soft hover:text-adm-ink">
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}
            {mode === "rename" && (
              <div className="space-y-3 rounded-xl bg-adm-bg p-4">
                <p className="text-sm font-medium text-adm-ink">เปลี่ยนชื่อผู้ใช้</p>
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" className={input} />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => renameCoachLogin(coachId, username))}
                    className={btn.smallPrimary}
                  >
                    {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                    บันทึก
                  </button>
                  <button type="button" onClick={() => setMode("view")} className="px-3 text-sm text-adm-soft hover:text-adm-ink">
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}

            {mode === "view" && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPassword(randomPassword());
                    setMode("reset");
                  }}
                  className={btn.small}
                >
                  <RotateCcw className="h-4 w-4" />
                  ตั้งรหัสผ่านใหม่
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUsername(account.username);
                    setMode("rename");
                  }}
                  className={btn.small}
                >
                  <Pencil className="h-4 w-4" />
                  เปลี่ยนชื่อผู้ใช้
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (!account.isActive || confirm("ระงับบัญชีนี้? โค้ชจะเข้าสู่ระบบไม่ได้จนกว่าจะเปิดใช้งานอีกครั้ง")) {
                      run(() => toggleCoachLogin(coachId));
                    }
                  }}
                  className={account.isActive ? btn.smallDanger : btn.smallGood}
                >
                  {account.isActive ? <ShieldOff className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                  {account.isActive ? "ระงับบัญชี" : "เปิดใช้งานอีกครั้ง"}
                </button>
                <button type="button" disabled={pending} onClick={() => run(() => emailCoachLogin(coachId))} className={btn.small}>
                  <Mail className="h-4 w-4" />
                  ส่งอีเมลแจ้งบัญชี
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (confirm(`ลบบัญชี ${account.username}? ประวัติและใบอนุญาตของผู้ฝึกสอนยังอยู่`)) {
                      setUsername(suggestedUsername);
                      run(() => deleteCoachLogin(coachId));
                    }
                  }}
                  className={btn.smallDanger}
                >
                  <Trash2 className="h-4 w-4" />
                  ลบบัญชี
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
