import Link from "next/link";
import { LEVEL_META, type AcademyLevel } from "@/lib/academy";
import type { LevelProgress } from "@/lib/academy/level-progress";
import { APPLICATION_STATUS } from "@/lib/academy/portal";
import { Coin, LEVEL_TEXT, Progress } from "@/components/academy/PortalUi";
import { ChevronRight } from "lucide-react";

// ระดับที่มีใบสมัครค้างอยู่ → หน้ากรอก · ระดับอื่น → หน้าดูว่าต้องกรอกอะไรบ้าง
export const levelHref = (p: LevelProgress) => (p.open ? `/academies/portal/applications/${p.open.id}` : `/academies/portal/applications/level/${p.level.toLowerCase()}`);

// เลือกเหรียญเพื่อเปิดหน้ากรอกเอกสารของระดับนั้น พร้อมบอกว่ากรอกถึงไหนแล้ว
export function LevelSwitch({ levels, active }: { levels: LevelProgress[]; active?: AcademyLevel }) {
  return (
    <nav aria-label="เลือกระดับใบอนุญาต" className="grid gap-3 sm:grid-cols-3">
      {levels.map((p) => {
        const on = p.level === active;
        return (
          <Link
            key={p.level}
            href={levelHref(p)}
            aria-current={on ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-2xl p-4 ring-2 transition ${on ? "bg-[#e6f3fc] ring-[#1e96dc]" : "bg-white ring-slate-200 hover:ring-[#9fd0f0]"}`}
          >
            <Coin level={p.level} className="w-14 flex-none" />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2">
                <span className="text-lg font-bold" style={{ color: LEVEL_TEXT[p.level] }}>
                  {LEVEL_META[p.level].label}
                </span>
                {p.open && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${APPLICATION_STATUS[p.open.status].tone}`}>{APPLICATION_STATUS[p.open.status].label}</span>}
              </span>
              {p.open ? (
                <>
                  <span className="block text-sm text-slate-600">
                    กรอกแล้ว <b className="font-semibold text-[#0b1220]">{p.open.filled}/{p.total}</b> ข้อ
                  </span>
                  <Progress value={p.open.filled} max={p.total} className="mt-1.5" />
                </>
              ) : (
                <span className="block text-sm text-slate-500">ดูข้อที่ต้องกรอก {p.total} ข้อ</span>
              )}
            </span>
            <ChevronRight className="h-5 w-5 flex-none text-slate-300 group-hover:text-[#1e96dc]" />
          </Link>
        );
      })}
    </nav>
  );
}
