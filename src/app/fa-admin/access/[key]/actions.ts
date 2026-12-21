"use server";

import { notFound } from "next/navigation";
import { signIn } from "@/lib/auth/sign-in";
import { isFaLoginKey } from "@/lib/auth/staff-login";

// ตรวจ key ซ้ำฝั่งเซิร์ฟเวอร์ — เรียก action นี้ตรงๆ โดยไม่มี key ที่ถูกต้องไม่ได้
export async function faLogin(formData: FormData) {
  const key = String(formData.get("key") ?? "");
  if (!isFaLoginKey(key)) notFound();
  await signIn(formData, `/fa-admin/access/${key}`, "fa");
}
