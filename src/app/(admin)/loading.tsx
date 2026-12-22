import { PageSkeleton } from "@/components/ui/PageSkeleton";

// โครงหน้าระหว่างรอข้อมูลของทุกหน้าในระบบจัดการฝ่ายเทคนิค (แถบซ้าย/แถบบนอยู่ใน layout ขึ้นครบแล้ว)
export default function Loading() {
  return <PageSkeleton />;
}
