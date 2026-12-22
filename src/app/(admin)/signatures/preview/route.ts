import { canManage } from "@/lib/auth/permissions";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { thaiDate, todayThai } from "@/lib/license/renewal";
import { generateAfcDiplomaPdf, generateAfcLicencePdf } from "@/lib/license/certificate-afc";

// ใบประกาศตัวอย่าง (ชื่อสมมติ) เพื่อดูลายเซ็นที่จะใช้กับใบที่ออกวันที่ ?date=YYYY-MM-DD · ?type=licence = ด้านหลังบัตรใบอนุญาต
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canManage(user, "coach")) return new NextResponse(null, { status: 404 });
  const sp = new URL(request.url).searchParams;
  const issueDate = thaiDate(sp.get("date") ?? "") ?? thaiDate(todayThai())!;
  const expireDate = new Date(issueDate);
  expireDate.setFullYear(expireDate.getFullYear() + 3);
  const sample = {
    licenseType: "C",
    nameTh: "ตัวอย่าง ใบประกาศ",
    nameEn: "Sample Coach Name",
    dob: new Date("1990-01-01T00:00:00+07:00"),
    afcId: "AFC-SAMPLE",
    issueDate,
    expireDate,
    certificateNo: "C-00/0000",
    photoUrl: null,
  };
  const pdf = sp.get("type") === "licence" ? await generateAfcLicencePdf(sample) : await generateAfcDiplomaPdf(sample);
  return new NextResponse(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline; filename=signature-preview.pdf", "Cache-Control": "no-store" } });
}
