import { canManage } from "@/lib/auth/permissions";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_SIGNATORIES } from "@/lib/license/signatures";

// รูปลายเซ็นสำหรับแสดงในหน้าจัดการ (แอดมินเท่านั้น) — default-1..3 = ลายเซ็นเดิมที่ติดมากับระบบ · ตัวเลข = ลายเซ็นในฐานข้อมูล
// ไม่ใส่รูปลงในหน้าเว็บโดยตรง และไม่เก็บในที่เก็บไฟล์สาธารณะ
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canManage(user, "coach")) return new NextResponse(null, { status: 404 });
  const { key } = await params;
  let png: Buffer | null = null;
  const d = key.match(/^default-([123])$/);
  if (d) {
    const def = DEFAULT_SIGNATORIES.find((s) => s.slot === Number(d[1]))!;
    png = await readFile(path.join(process.cwd(), "src", "assets", "certificates", def.file));
  } else if (/^\d+$/.test(key)) {
    const row = await prisma.certificateSignature.findUnique({ where: { id: Number(key) }, select: { imageData: true } });
    const m = row?.imageData?.match(/^data:image\/png;base64,(.+)$/);
    if (m) png = Buffer.from(m[1], "base64");
  }
  if (!png) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store" } });
}
