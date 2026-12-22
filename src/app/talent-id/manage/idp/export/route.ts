import { can } from "@/lib/auth/permissions";
import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { requireUser } from "@/lib/auth";
import { adminGender } from "@/lib/talent-id/data";
import { FEET, GENDERS, be, posLabel } from "@/lib/talent-id/constants";
import { IDP_FIELDS, IDP_STATUS, currentSeason, idpText, projectedHeight } from "@/lib/talent-id/idp";
import { ageOn, loadIdpRows, readIdpFilter } from "@/lib/talent-id/idp-data";

// IDP เป็น Excel (1 แถว = นักกีฬา 1 คน · ทุกช่องของแบบฟอร์มและการประเมิน) — ตัวกรองเดียวกับหน้ารวม หรือ ?p=รายคน · เฉพาะแอดมิน/เจ้าหน้าที่
// หัวคอลัมน์ระบายสีตามผู้กรอก: ข้อมูลนักกีฬา (เทา) · นักกีฬากรอก (ทอง) · โค้ชกรอก (ฟ้า) · บันทึกส่วนตัวของโค้ช (แดงอ่อน)
const FILL = { info: "FFEDEFEC", player: "FFFBF0C6", coach: "FFE3ECFA", private: "FFFBE3E3" } as const;
const time = (d: Date | null | undefined) => (d ? d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");

export async function GET(request: NextRequest) {
  const user = await requireUser();
  if (!can(user, "talent")) return new NextResponse("Forbidden", { status: 403 });
  const sp = Object.fromEntries([...new Set(request.nextUrl.searchParams.keys())].map((k) => [k, request.nextUrl.searchParams.getAll(k)]));
  const f = readIdpFilter(sp, await adminGender(), currentSeason());
  const all = await loadIdpRows(f);
  const rows = f.status ? all.filter((r) => (r.idp?.status ?? "NONE") === f.status) : all;

  const info: [string, number, (r: (typeof rows)[number]) => string | number][] = [
    ["Player ID", 12, (r) => r.player.code],
    ["ชื่อ", 16, (r) => r.player.firstName],
    ["นามสกุล", 18, (r) => r.player.lastName],
    ["ชื่อเล่น", 10, (r) => r.player.nickname ?? ""],
    ["เพศ", 6, (r) => GENDERS[r.player.gender as "M" | "F"] ?? ""],
    ["วันเกิด", 12, (r) => (r.player.dob ? r.player.dob.toISOString().slice(0, 10) : "")],
    ["ปีเกิด (พ.ศ.)", 11, (r) => be(r.player.birthYear) ?? ""],
    ["อายุ", 6, (r) => ageOn(r.player.dob) ?? ""],
    ["ตำแหน่ง (ฐานข้อมูล)", 13, (r) => posLabel(r.player.position)],
    ["เท้าที่ถนัด", 10, (r) => (r.player.foot ? (FEET[r.player.foot as keyof typeof FEET] ?? "") : "")],
    ["ส่วนสูง (ซม.)", 10, (r) => r.player.heightCm ?? ""],
    ["น้ำหนัก (กก.)", 10, (r) => r.player.weightKg ?? ""],
    ["สโมสร", 20, (r) => r.player.club ?? ""],
    ["โรงเรียน", 20, (r) => r.player.school ?? ""],
    ["ปี IDP", 7, () => f.season],
    ["สถานะ", 20, (r) => (r.idp ? IDP_STATUS[r.idp.status].label : "ยังไม่เริ่ม")],
    ["นักกีฬากรอก (ช่องหลัก)", 12, (r) => `${r.progress.done}/${r.progress.total}`],
    ["ส่งเมื่อ", 16, (r) => time(r.idp?.submittedAt)],
    ["ตรวจเมื่อ", 16, (r) => time(r.idp?.reviewedAt)],
    ["ผู้ตรวจ", 22, (r) => r.idp?.reviewedBy ?? ""],
    ["อัปเดตล่าสุด", 16, (r) => time(r.idp?.updatedAt)],
    ["ส่วนสูงเมื่อโตเต็มที่ (ประมาณ)", 14, (r) => projectedHeight(r.idp?.data, r.player.gender) ?? ""],
  ];

  const wb = new ExcelJS.Workbook();
  wb.creator = "FA Thailand Talent ID";
  const s = wb.addWorksheet(`IDP ${f.season}`, { views: [{ state: "frozen", xSplit: 3, ySplit: 1 }] });
  s.columns = [
    ...info.map(([header, width]) => ({ header, width })),
    ...IDP_FIELDS.map((x) => ({ header: x.who === "private" ? `${x.label} (ส่วนตัว)` : x.label, width: x.type === "textarea" ? 36 : x.type === "number" ? 11 : 18 })),
  ];
  const head = s.getRow(1);
  head.font = { bold: true, color: { argb: "FF171717" } };
  head.alignment = { vertical: "middle", wrapText: true };
  head.height = 42;
  head.eachCell((cell, col) => {
    const field = IDP_FIELDS[col - info.length - 1];
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: field ? FILL[field.who] : FILL.info } };
  });

  for (const r of rows) {
    const row = s.addRow([
      ...info.map(([, , get]) => get(r)),
      ...IDP_FIELDS.map((x) => {
        const val = idpText(r.idp?.data, x.key);
        return x.type === "number" && val !== "" && Number.isFinite(Number(val)) ? Number(val) : val;
      }),
    ]);
    row.alignment = { vertical: "top", wrapText: true };
  }
  s.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: info.length + IDP_FIELDS.length } };

  const buf = await wb.xlsx.writeBuffer();
  const name = `IDP-${f.season}${rows.length === 1 ? `-${rows[0].player.code}` : ""}.xlsx`;
  return new NextResponse(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
