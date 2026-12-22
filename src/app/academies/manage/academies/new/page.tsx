import { requireArea } from "@/lib/auth";
import { getProvinceOptions } from "@/lib/geo/thai-address";
import { ResultForm } from "@/components/ui/ResultForm";
import { Card, PageBody, PageHeader, btn } from "@/components/academy/ManageUi";
import { createAcademy } from "../../actions";
import { AcademyFields, LicenceFields } from "../../fields";
import { BadgeCheck, Building2, Plus } from "lucide-react";

export default async function NewAcademyPage() {
  await requireArea("academy");
  const provinces = getProvinceOptions().map((p) => p.nameTh);
  return (
    <>
      <PageHeader title="เพิ่มอคาเดมี" description="เพิ่มอคาเดมีเข้าทะเบียนโดยเจ้าหน้าที่ — อคาเดมีสมัครเองได้ที่หน้าสมัครของพอร์ทัล" crumbs={[{ href: "/academies/manage/academies", label: "อคาเดมี" }]} />
      <PageBody>
        <ResultForm action={createAcademy} className="space-y-6">
          <Card title="ข้อมูลอคาเดมี" icon={Building2}>
            <AcademyFields provinces={provinces} />
          </Card>
          <Card title="ใบอนุญาตใบแรก (ไม่บังคับ)" icon={BadgeCheck} tone="amber">
            <p className="mb-4 text-xs text-slate-500">เลือกระดับเพื่อออกใบอนุญาตพร้อมกัน · เลขที่ใบอนุญาตเว้นว่างได้ ระบบออกเลขให้อัตโนมัติ (FAT-G-ปี-ลำดับ)</p>
            <LicenceFields />
          </Card>
          <button type="submit" className={btn.primary}>
            <Plus className="h-4 w-4" />
            เพิ่มอคาเดมี
          </button>
        </ResultForm>
      </PageBody>
    </>
  );
}
