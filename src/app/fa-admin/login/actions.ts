"use server";

import { signIn } from "@/lib/auth/sign-in";

// เข้าสู่ระบบหลังบ้านเว็บ FA Thailand — รับเฉพาะบัญชีผู้ดูแลระบบและเจ้าหน้าที่เว็บ FA Thailand (ล็อกบัญชีเมื่อใส่รหัสผิดรัวๆ ใน signIn)
export async function faLogin(formData: FormData) {
  await signIn(formData, "/fa-admin/login", "fa");
}
