import { FaChrome } from "@/components/fa-home/FaChrome";
import { FaFooter } from "@/components/fa-home/FaPage";
import { faMenu, faTeams } from "@/lib/fa-cms/store";

// เว็บสมาคมฯ (FA Thailand) — หน้าแรก / และทุกหมวด (ไฮไลต์ ข่าวสาร ชุดแข่งขัน ... ติดต่อ) ใช้หัวเว็บ + ท้ายเว็บชุดเดียวกัน · โทนมนแบบฝ่ายเทคนิค: พื้นครีมอุ่น การ์ดขาวมุมโค้ง กรมท่า + ทอง หัวข้อ Kanit ตัวตรง
// ฝ่ายเทคนิค (/technical และหมวดย่อย) อยู่นอกกลุ่มนี้ มีหัวเว็บของตัวเอง
// แถบเมนู ข่าว ทีมชาติ เอกสาร แก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin)
export default async function FaLayout({ children }: { children: React.ReactNode }) {
  const [nav, teams] = await Promise.all([faMenu(), faTeams()]);
  // รายการค้นหา (/ หรือ Ctrl+K) ไม่ฝังมากับหน้า — FaChrome โหลดจาก /api/search/fa เมื่อเปิดช่องค้นหา

  return (
    <div id="top" className="flex min-h-svh flex-col bg-[#F6F4EE] text-[#0A2033]">
      <FaChrome nav={nav} teams={teams.map((t) => ({ slug: t.slug, short: t.short, group: t.group }))} />
      <main className="flex-1">{children}</main>
      <FaFooter />
    </div>
  );
}
