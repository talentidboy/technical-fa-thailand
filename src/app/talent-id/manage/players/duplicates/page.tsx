import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS } from "@/lib/talent-id/constants";
import { DUP_REASONS, duplicateGroups } from "@/lib/talent-id/players";
import { Empty, PageHead, T } from "@/components/talent-id/TidUi";
import { DuplicateGroupCard } from "@/components/talent-id/PlayerMerge";

// ตรวจข้อมูลซ้ำ: กลุ่มนักกีฬาที่อาจเป็นคนเดียวกัน (ชื่อเหมือน/สะกดใกล้กัน · เบอร์โทรตรงกัน · นามสกุล+วันเกิดตรงกัน)
// เจ้าหน้าที่เลือกคนหลักแล้วกดรวม หรือกด "ไม่ใช่คนเดียวกัน" ให้หายจากรายการ
export default async function DuplicatesPage() {
  await requireArea("talent");
  const gender = await adminGender();
  const groups = await duplicateGroups(gender);
  return (
    <>
      <Link href="/talent-id/manage/players" className="mb-4 inline-flex items-center gap-1.5 text-sm text-tid-muted hover:text-tid-text">
        <ArrowLeft className="h-4 w-4" /> ฐานข้อมูลนักกีฬา
      </Link>
      <PageHead
        title="ตรวจข้อมูลซ้ำ"
        desc={`นักกีฬา${GENDERS[gender]}ที่อาจเป็นคนเดียวกัน ${groups.length} กลุ่ม · เทียบข้อมูลแล้วเลือกคนหลัก กด "รวม" ถ้าเป็นคนเดียวกัน หรือ "ไม่ใช่คนเดียวกัน" เพื่อไม่ให้แสดงอีก · คู่ที่มีเลขบัตรประชาชนทั้งคู่ถือว่าเป็นคนละคน`}
      />
      {groups.length ? (
        <div className="space-y-4">
          {groups.map((g) => (
            <DuplicateGroupCard key={g.players.map((p) => p.id).join("-")} players={g.players} reasons={g.reasons.map((r) => DUP_REASONS[r])} />
          ))}
        </div>
      ) : (
        <div className={`${T.card} p-5`}>
          <Empty>ไม่พบข้อมูลที่อาจซ้ำ</Empty>
        </div>
      )}
    </>
  );
}
