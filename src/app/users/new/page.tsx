import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserPlus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { PageHeader, Panel, btn } from "@/components/admin/ui";
import { ResultForm } from "@/components/ui/ResultForm";
import { createUser } from "../actions";
import { UserFields } from "../UserFields";

export const metadata: Metadata = { title: "เพิ่มผู้ใช้งาน" };

export default async function NewUserPage() {
  const me = await getCurrentUser();
  if (me?.role !== "ADMIN") redirect("/admin");
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8">
      <PageHeader title="เพิ่มผู้ใช้งาน" description="ส่งอีเมลและรหัสผ่านเริ่มต้นให้เจ้าหน้าที่ แล้วให้เปลี่ยนรหัสผ่านเองหลังเข้าสู่ระบบครั้งแรก" back={{ href: "/users", label: "ผู้ใช้งานระบบ" }} />
      <Panel>
        <ResultForm action={createUser}>
          <UserFields />
          <button type="submit" className={`${btn.primary} mt-8`}>
            <UserPlus className="h-4 w-4" />
            เพิ่มผู้ใช้งาน
          </button>
        </ResultForm>
      </Panel>
    </div>
  );
}
