"use server";

import { redirect } from "next/navigation";
import { destroySession } from "@/lib/auth";
import { signIn } from "@/lib/auth/sign-in";

// บัญชีสเกาต์ (role SCOUT) — เข้าสู่ระบบ/ออกจากระบบ (บัญชีสร้างโดยเจ้าหน้าที่ที่ /talent-id/manage/scouts)
export async function scoutLogin(fd: FormData) {
  await signIn(fd, "/talent-id/scout/login", "scout");
}

export async function scoutLogout() {
  await destroySession();
  redirect("/talent-id/scout/login");
}
