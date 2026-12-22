import { PageSkeleton } from "@/components/ui/PageSkeleton";

// โครงหน้าระหว่างรอข้อมูลของพอร์ทัลอคาเดมี
export default function Loading() {
  return <PageSkeleton rows={5} />;
}
