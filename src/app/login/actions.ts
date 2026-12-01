"use server";

import { destroySession } from "@/lib/auth";
import { signIn } from "@/lib/sign-in";
import { redirect } from "next/navigation";

// โค้ช → หน้าของฉัน · อคาเดมี → พอร์ทัล · แอดมิน/เจ้าหน้าที่ → ศูนย์ควบคุม (งานค้างทุกหมวด)
export async function login(formData: FormData) {
  await signIn(formData, "/login");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
