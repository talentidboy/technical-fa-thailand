import { CsChrome } from "@/components/changsuek/CsChrome";
import { CsFooter } from "@/components/changsuek/CsFooter";
import { faNtUpdated, faTeams } from "@/lib/fa-cms/store";

// "ฟุตบอลทีมชาติไทย" (เดิมชื่อช้างศึก · ทุกหน้าใต้ /thailand-national-team) — เว็บย่อยของทีมชาติไทย มีหัวเว็บ/ท้ายเว็บของตัวเอง (โทนมืดแบบเว็บสโมสร)
// แยกจากเว็บสมาคมฯ (กลุ่ม (fa)) — มีปุ่ม "FA Thailand" กลับเว็บสมาคมฯ ทั้งหัวเว็บและท้ายเว็บ
// ทีม นักเตะ โค้ช ข่าว แก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin)
export default async function ChangsuekLayout({ children }: { children: React.ReactNode }) {
  const [CS_TEAMS, updated] = await Promise.all([faTeams(), faNtUpdated()]);
  // รายการค้นหา (นักเตะ ทีม โค้ช ข่าว) ไม่ฝังมากับหน้า — CsChrome โหลดจาก /api/search/nt เมื่อเปิดช่องค้นหา

  return (
    <div id="top" className="flex min-h-svh flex-col bg-[#050E1A] text-white">
      <CsChrome teams={CS_TEAMS.map((t) => ({ slug: t.slug, short: t.short, group: t.group }))} />
      <main className="flex-1">{children}</main>
      <CsFooter teams={CS_TEAMS} updated={updated} />
    </div>
  );
}
