import { requireCoach } from "@/lib/auth";
import { getCoachCardData } from "@/lib/coach/card-data";
import { getOrigin } from "@/lib/origin";
import { CoachCard } from "@/components/coach/CoachCard";
import { PageHeader } from "@/components/admin/ui";

export default async function MyCardPage() {
  const user = await requireCoach();
  const origin = await getOrigin();
  const data = await getCoachCardData(user.coachId!, origin);

  if (!data) {
    return <p className="text-sm text-red-600">ไม่พบข้อมูลผู้ฝึกสอนของคุณ</p>;
  }

  const { card } = data;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="บัตรของฉัน" description="ใช้แสดงตัวในสนาม ผู้ตรวจสแกน QR เพื่อดูใบอนุญาตล่าสุดได้ทันที" />
      <CoachCard {...card} />
    </div>
  );
}
