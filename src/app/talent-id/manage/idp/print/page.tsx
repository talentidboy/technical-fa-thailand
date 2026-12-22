import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { adminGender } from "@/lib/talent-id/data";
import { fullName } from "@/lib/talent-id/constants";
import { currentSeason } from "@/lib/talent-id/idp";
import { filterQuery, loadIdpRows, readIdpFilter } from "@/lib/talent-id/idp-data";
import { IdpReport } from "@/components/talent-id/IdpReport";
import { PrintButton } from "@/components/talent-id/ClientBits";
import { Empty } from "@/components/talent-id/TidUi";

type SP = Promise<Record<string, string | string[] | undefined>>;
const MAX = 300;

async function load(searchParams: SP) {
  const f = readIdpFilter(await searchParams, await adminGender(), currentSeason());
  // ติ๊กเลือกรายคน → พิมพ์ทุกคนที่เลือก (คนที่ยังไม่เริ่มได้เอกสารเปล่าไว้กรอกมือ) · ทั้งหมดตามตัวกรอง → เฉพาะคนที่มี IDP
  const rows = (await loadIdpRows(f, MAX + 1)).filter((r) => r.idp || f.codes?.length);
  return { f, rows };
}

// ชื่อหน้า = ชื่อไฟล์ตอนบันทึกเป็น PDF
export async function generateMetadata({ searchParams }: { searchParams: SP }) {
  const { f, rows } = await load(searchParams);
  return { title: rows.length === 1 ? `IDP ${f.season} ${rows[0].player.code} ${fullName(rows[0].player)}` : `IDP ${f.season} (${rows.length} คน)` };
}

// เอกสาร IDP สำหรับพิมพ์ / บันทึกเป็น PDF (A4 คนละหน้า) — ทีละคน ที่ติ๊กเลือก หรือทั้งหมดตามตัวกรองของหน้ารวม
export default async function IdpPrint({ searchParams }: { searchParams: SP }) {
  await requireArea("talent");
  const { f, rows } = await load(searchParams);
  const shown = rows.slice(0, MAX);
  const back = f.codes?.length === 1 ? `/talent-id/manage/idp/${f.codes[0]}?season=${f.season}` : `/talent-id/manage/idp?${filterQuery({ ...f, codes: [] })}`;
  const printedAt = new Date();

  return (
    <div className="print:m-0">
      <style>{"@page { size: A4; margin: 11mm 12mm; }"}</style>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={back} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-gold-ink">
          <ArrowLeft className="h-4 w-4" /> กลับ
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-tid-muted">
            {shown.length} คน · ปี {f.season} · บันทึกเป็น PDF: กดปุ่มแล้วเลือกปลายทาง &quot;บันทึกเป็น PDF&quot;
          </p>
          {shown.length > 0 && <PrintButton label="พิมพ์ / บันทึกเป็น PDF" className="inline-flex min-h-10 items-center gap-2 rounded-[9px] bg-tid-gold px-4 text-sm font-extrabold text-tid-on-gold hover:bg-tid-gold-hover" />}
        </div>
      </div>
      {rows.length > MAX && <p className="mb-4 text-sm text-tid-red print:hidden">แสดง {MAX} คนแรก — กรองให้น้อยลง (เช่น เลือกอีเวนต์หรือสถานะ) แล้วพิมพ์เป็นชุด</p>}
      {!shown.length && <Empty>ไม่มี IDP ในตัวกรองนี้</Empty>}
      <div className="space-y-8 print:space-y-0">
        {shown.map((r, i) => (
          <div key={r.player.id} className={`mx-auto w-full max-w-[210mm] rounded-sm bg-white p-[12mm] shadow-xl print:p-0 print:shadow-none ${i ? "print:break-before-page" : ""}`}>
            <IdpReport row={r} season={f.season} audience="staff" printedAt={printedAt} />
          </div>
        ))}
      </div>
    </div>
  );
}
