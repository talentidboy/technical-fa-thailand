import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { CopyCheck, Plus } from "lucide-react";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS } from "@/lib/talent-id/constants";
import { SOURCE_COLUMNS, gridRows } from "@/lib/talent-id/players";
import { PageHead, T } from "@/components/talent-id/TidUi";
import { PlayerGrid, type SourceCol } from "@/components/talent-id/PlayerGrid";

// ฐานข้อมูลนักกีฬา (แยกชาย/หญิงตามสวิตช์ด้านบน) แบบตารางที่แก้ได้ทุกช่อง — ใช้งานแบบ Airtable
export default async function PlayersPage() {
  await requireArea("talent");
  const gender = await adminGender();
  const rows = await gridRows(gender);
  // คอลัมน์ข้อมูลเดิมจาก Airtable: แสดงเฉพาะที่มีข้อมูลในฐานนี้
  const sources: SourceCol[] = SOURCE_COLUMNS.filter((c) => rows.some((r) => r.src[c.key] != null)).map((c) => ({
    key: c.key,
    label: c.label,
    kind: "bool" in c ? "bool" : "number" in c ? "number" : "link" in c ? "link" : "text",
  }));
  return (
    <>
      <PageHead
        title="ฐานข้อมูลนักกีฬา"
        desc={`ฐานข้อมูล${GENDERS[gender]} · Player ID กลางหนึ่งคนต่อหนึ่งบัญชี ใช้สมัครได้ทุกอีเวนต์ · แก้ในตารางได้ทันที`}
        action={
          <>
            <Link href="/talent-id/manage/players/duplicates" className={T.btn2}>
              <CopyCheck className="h-4 w-4" /> ตรวจข้อมูลซ้ำ
            </Link>
            <Link href="/talent-id/manage/players/new" className={T.btn}>
              <Plus className="h-4 w-4" /> เพิ่มนักกีฬา
            </Link>
          </>
        }
      />
      <PlayerGrid key={gender} rows={rows} sources={sources} gender={gender} />
    </>
  );
}
