import { PageSkeleton } from "@/components/ui/PageSkeleton";

// โครงหน้าระหว่างรอข้อมูล (แถบซ้ายอยู่ใน AdminFrame ขึ้นครบแล้ว) — ระยะขอบเท่าหน้าในระบบจัดการ
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-10 sm:py-10">
      <PageSkeleton />
    </div>
  );
}
