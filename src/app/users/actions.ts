"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createSystemUser(formData: FormData) {
  await requireAdmin();

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const roleRaw = String(formData.get("role") ?? "STAFF");
  // หน้านี้จัดการเฉพาะบัญชี Admin/เจ้าหน้าที่ — กันไว้อีกชั้นเผื่อมีการยิงฟอร์มที่ถูกแก้ไข values มา
  const role = roleRaw === "ADMIN" ? "ADMIN" : "STAFF";

  if (!email || password.length < 8) {
    redirect("/users?error=invalid_input");
  }
  // ADMIN กับ STAFF ใช้ทางเข้าเดียวกัน → อีเมลห้ามซ้ำกันในสองบทบาทนี้ (ซ้ำกับบัญชีโค้ช/อคาเดมีได้)
  // ADMIN ใช้ทางเข้าหลังบ้านเว็บ FA Thailand ร่วมกับ FA_STAFF ด้วย → อีเมลแอดมินห้ามซ้ำกับเจ้าหน้าที่เว็บ FA Thailand
  if (await prisma.systemUser.findFirst({ where: { email, role: { in: role === "ADMIN" ? ["ADMIN", "STAFF", "FA_STAFF"] : ["ADMIN", "STAFF"] } }, select: { id: true } })) {
    redirect("/users?error=email_taken");
  }

  const passwordHash = await hashPassword(password);
  await prisma.systemUser.create({
    data: { email, passwordHash, role, coachId: null },
  });

  revalidatePath("/users");
}

export async function deleteSystemUser(formData: FormData) {
  const currentAdmin = await requireAdmin();
  const id = Number(formData.get("id"));

  if (id === currentAdmin.id) {
    throw new Error("ไม่สามารถลบบัญชีของตัวเองได้");
  }

  // จำกัดขอบเขตไว้เฉพาะบัญชี Admin/เจ้าหน้าที่ — บัญชีผู้ฝึกสอนต้องลบผ่าน /coaches/accounts เท่านั้น
  await prisma.systemUser.deleteMany({ where: { id, role: { in: ["ADMIN", "STAFF"] } } });
  revalidatePath("/users");
}
