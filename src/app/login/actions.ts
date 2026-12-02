"use server";

import { destroySession } from "@/lib/auth";
import { signIn } from "@/lib/sign-in";
import { redirect } from "next/navigation";

// โค้ช → หน้าของฉัน · อคาเดมี → พอร์ทัล · แอดมิน/เจ้าหน้าที่เข้าทางนี้ไม่ได้ (ใช้ลิงก์ลับ — lib/staff-login.ts)
export async function login(formData: FormData) {
  await signIn(formData, "/login");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
