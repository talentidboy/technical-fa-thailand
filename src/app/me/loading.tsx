import { PageSkeleton } from "@/components/ui/PageSkeleton";

// โครงหน้าระหว่างรอข้อมูลของพอร์ทัลโค้ช (/me)
export default function Loading() {
  return <PageSkeleton rows={5} />;
}
