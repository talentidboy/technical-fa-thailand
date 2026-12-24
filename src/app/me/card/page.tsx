import { requireCoach } from "@/lib/auth";
import { getCoachCardData } from "@/lib/coach/card-data";
import { getOrigin } from "@/lib/origin";
import { CoachCard } from "@/components/coach/CoachCard";
import Link from "next/link";
import { Callout, PageHeader, btn } from "@/components/admin/ui";

export default async function MyCardPage() {
  const user = await requireCoach();
  const origin = await getOrigin();
  const data = await getCoachCardData(user.coachId!, origin);

  if (!data) {
    return <p className="text-sm text-red-600">ไม่พบข้อมูลผู้ฝึกสอนของคุณ</p>;
  }

  const { card } = data;
  const missing = [
    ["รูปถ่าย", card.photoUrl],
    ["เลขประจำตัวประชาชน", card.idNumber],
    ["ชื่อภาษาอังกฤษ", card.nameEn],
    ["วันเกิด", card.dob],
    ["เพศ", card.gender],
    ["สัญชาติ", card.nationality],
    ["ที่อยู่", card.address],
  ]
    .filter(([, v]) => !v)
    .map(([label]) => label);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="บัตรของฉัน" description="ใช้แสดงตัวในสนาม ผู้ตรวจสแกน QR เพื่อดูใบอนุญาตล่าสุดได้ทันที บัตรมีเลขบัตรประชาชนและที่อยู่ของคุณ ระวังการโพสต์รูปลงที่สาธารณะ" />
      {missing.length > 0 && (
        <div className="mb-6">
          <Callout
            tone="warn"
            title="บัตรยังมีข้อมูลไม่ครบ"
            action={
              <Link href="/me/settings" className={btn.secondary}>
                กรอกข้อมูล
              </Link>
            }
          >
            ยังขาด {missing.join(" ")}
          </Callout>
        </div>
      )}
      <CoachCard {...card} />
    </div>
  );
}
