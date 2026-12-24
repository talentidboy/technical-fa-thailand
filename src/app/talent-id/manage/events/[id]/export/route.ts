import { can } from "@/lib/auth/permissions";
import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { averageGrade } from "@/lib/talent-id/data";
import { MARKS, PERFORMANCE, POTENTIAL, averagePerf, menLabels, readSheet, styleLabels, type Mark } from "@/lib/talent-id/scout-sheet";
import { ENTRY_STATUS, FEET, be, bibText, posLabel, teamName } from "@/lib/talent-id/constants";

const HEAD_FONT = { bold: true, color: { argb: "FF171717" } } as const;
const HEAD_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFBF0C6" } } as const;
const SOURCE: Record<string, string> = { APPLIED: "สมัครเอง", INVITED: "เรียกตัว", WALKIN: "ลงทะเบียนหน้างาน" };
const time = (d: Date | null) => (d ? d.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");

// ดาวน์โหลดรายชื่อของอีเวนต์เป็น Excel — แผ่น "รายชื่อ" (มีข้อมูลติดต่อผู้ปกครอง) + แผ่น "ผลประเมิน" และ "ใบประเมินของสเกาต์" (ข้อมูลลับ) · เฉพาะแอดมิน/เจ้าหน้าที่
// ?only=eval → เฉพาะผลประเมิน
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!can(user, "talent")) return new NextResponse("Forbidden", { status: 403 });
  const id = Number((await params).id);
  const ev = Number.isInteger(id) ? await prisma.talentEvent.findUnique({ where: { id } }) : null;
  if (!ev) return new NextResponse("Not found", { status: 404 });
  const onlyEval = request.nextUrl.searchParams.get("only") === "eval";

  const entries = await prisma.talentEntry.findMany({
    where: { eventId: id },
    include: { player: { omit: { extra: true } }, evaluations: { include: { scout: { select: { email: true, talentScout: { select: { name: true } } } } } } },
    orderBy: [{ team: "asc" }, { shirtNo: "asc" }, { id: "asc" }],
  });

  const wb = new ExcelJS.Workbook();
  wb.creator = "FA Thailand Talent ID";
  const sheet = (name: string, columns: [string, number][]) => {
    const s = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
    s.columns = columns.map(([header, width]) => ({ header, width }));
    s.getRow(1).font = HEAD_FONT;
    s.getRow(1).fill = HEAD_FILL;
    return s;
  };

  if (!onlyEval) {
    const s = sheet("รายชื่อ", [
      ["ลำดับ", 7],
      ["Player ID", 12],
      ["ชื่อ", 16],
      ["นามสกุล", 18],
      ["ชื่อเล่น", 10],
      ["ปีเกิด (พ.ศ.)", 11],
      ["ตำแหน่ง", 13],
      ["ตำแหน่งวันงาน", 13],
      ["เท้าที่ถนัด", 12],
      ["ส่วนสูง (ซม.)", 11],
      ["น้ำหนัก (กก.)", 11],
      ["สโมสร", 20],
      ["โรงเรียน", 22],
      ["จังหวัด", 14],
      ["โทรศัพท์", 14],
      ["ผู้ปกครอง", 18],
      ["โทรผู้ปกครอง", 14],
      ["ที่มา", 16],
      ["สถานะ", 20],
      ["ทีม", 6],
      ["เบอร์เสื้อ", 9],
      ["เลข 3 หลัก", 10],
      ["มาถึง", 18],
    ]);
    entries.forEach((e, i) => {
      const p = e.player;
      s.addRow([
        i + 1,
        p.code,
        p.firstName,
        p.lastName,
        p.nickname ?? "",
        be(p.birthYear) ?? "",
        posLabel(p.position),
        e.dayPosition ? posLabel(e.dayPosition) : "",
        p.foot ? (FEET[p.foot as keyof typeof FEET] ?? "") : "",
        p.heightCm ?? "",
        p.weightKg ?? "",
        p.club ?? "",
        p.school ?? "",
        p.province ?? "",
        p.phone ?? "",
        p.guardianName ?? "",
        p.guardianPhone ?? "",
        SOURCE[e.source] ?? e.source,
        ENTRY_STATUS[e.status as keyof typeof ENTRY_STATUS]?.label ?? e.status,
        e.team ? teamName(e.team) : "",
        e.shirtNo ?? "",
        e.bib ? bibText(e.bib) : "",
        time(e.checkedInAt),
      ]);
    });
  }

  // แผ่นสรุป: 1 คน = 1 แถว · แผ่นใบประเมิน: 1 ใบ = 1 แถว คอลัมน์ตามตาราง FIFA
  const rank = { A: 4, B: 3, C: 2, D: 1 } as Record<string, number>;
  const rows = entries
    .filter((e) => e.evaluations.length)
    .map((e) => {
      const sheets = e.evaluations.map((x) => ({ s: readSheet(x), by: x.scout.talentScout?.name ?? x.scout.email }));
      return { e, sheets, avg: averageGrade(sheets.map((x) => x.s.grade)), perf: averagePerf(sheets.map((x) => x.s)), watch: sheets.filter((x) => x.s.watch).length };
    })
    .sort((a, b) => (rank[b.avg ?? ""] ?? 0) - (rank[a.avg ?? ""] ?? 0) || (b.perf ?? 0) - (a.perf ?? 0) || b.watch - a.watch);
  const who = (e: (typeof entries)[number]) => [e.team ? teamName(e.team) : "", e.shirtNo ?? "", e.player.code, `${e.player.firstName} ${e.player.lastName}`, posLabel(e.dayPosition ?? e.player.position)];
  const WHO: [string, number][] = [
    ["ทีม", 6],
    ["เบอร์เสื้อ", 9],
    ["Player ID", 12],
    ["ชื่อ - นามสกุล", 26],
    ["ตำแหน่ง", 15],
  ];

  const sum = sheet("ผลประเมิน", [["อันดับ", 7], ...WHO, ["ปีเกิด (พ.ศ.)", 11], ["สโมสร", 20], ["ศักยภาพเฉลี่ย", 13], ["ฟอร์มเฉลี่ย", 11], ["ติดดาว", 8], ["จำนวนใบประเมิน", 14]]);
  rows.forEach(({ e, avg, perf, watch }, i) => sum.addRow([i + 1, ...who(e), be(e.player.birthYear) ?? "", e.player.club ?? "", avg ?? "", perf ?? "", watch, e.evaluations.length]));

  const each = sheet("ใบประเมินของสเกาต์", [
    ...WHO,
    ["สเกาต์", 20],
    ["Talent", 28],
    ["PHY", 9],
    ["TEC", 9],
    ["TAC", 9],
    ["MEN", 34],
    ["Look Like (Style)", 34],
    ["Performance", 18],
    ["Potential", 20],
    ["น่าจับตามอง", 12],
    ["Comment", 44],
    ["Link to video", 34],
  ]);
  const mark = (m: Mark | null) => (m ? MARKS[m] : "");
  for (const { e, sheets } of rows)
    for (const { s, by } of sheets)
      each.addRow([
        ...who(e),
        by,
        s.talent,
        mark(s.phy),
        mark(s.tec),
        mark(s.tac),
        menLabels(s).join(", "),
        [...styleLabels(s), s.look].filter(Boolean).join(", "),
        s.perf ? `${s.perf} ${PERFORMANCE[s.perf]}` : "",
        s.grade ? `${s.grade} ${POTENTIAL[s.grade].short}` : "",
        s.watch ? "ใช่" : "",
        s.note,
        s.video,
      ]).alignment = { vertical: "top", wrapText: true };

  return new NextResponse(new Uint8Array(await wb.xlsx.writeBuffer()), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="talent-${ev.code}${onlyEval ? "-evaluation" : ""}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
