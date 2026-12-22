"use server";

import { notFound } from "next/navigation";
import { isStaffLoginKey } from "@/lib/auth/staff-login";
import { checkCode, requestCode, setNewPassword, type ResetAudience, type ResetState } from "@/lib/auth/password-reset";
import { PUBLIC_AUDIENCES } from "./audiences";

// staffKey = กุญแจของลิงก์ลับเจ้าหน้าที่ — ขอรหัสของบัญชีเจ้าหน้าที่ได้จากหน้านั้นเท่านั้น
export async function sendResetCode(who: ResetAudience, staffKey: string | null, _prev: ResetState, fd: FormData): Promise<ResetState> {
  const allowed = who === "staff" ? isStaffLoginKey(String(staffKey ?? "")) : Object.hasOwn(PUBLIC_AUDIENCES, who);
  if (!allowed) notFound();
  return requestCode(who, String(fd.get("identifier") ?? ""));
}

export async function verifyResetCode(_prev: ResetState, fd: FormData): Promise<ResetState> {
  return checkCode(String(fd.get("code") ?? ""));
}

export async function saveNewPassword(_prev: ResetState, fd: FormData): Promise<ResetState> {
  return setNewPassword(String(fd.get("newPassword") ?? ""), String(fd.get("confirmPassword") ?? ""));
}
