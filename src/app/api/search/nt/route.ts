import { ntSearchItems } from "@/lib/site-search";

// รายการค้นหาของเว็บฟุตบอลทีมชาติไทย (JSON) — สร้างแบบ static เก็บไว้ 5 นาที · หลังบ้านบันทึกแล้ว updateTag("fa") ได้ข้อมูลใหม่ทันที
export const revalidate = 300;

export async function GET() {
  return Response.json(await ntSearchItems());
}
