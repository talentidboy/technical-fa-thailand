import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { HomeButton } from "@/components/ui/HomeButton";
import { display } from "@/components/typefaces/display";

// แถบบน/ท้ายของหน้าข่าวประกาศ (รวมข่าว + อ่านข่าว) — กรมท่า + เส้นทองแบบเดียวกับหน้าแรก · ชื่อหมวดพากลับหน้ารวมข่าว · ปุ่มหน้าแรกมุมขวาสุดเหมือนทุกหมวด
export function NewsHeader() {
  return (
    <header className="sticky top-0 z-30 bg-[#04223a] text-white shadow-[0_12px_32px_-24px_rgb(0_0_0/0.8)]">
      <div className="h-0.5 bg-linear-to-r from-amber-500 via-amber-300 to-amber-500" />
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link href="/news" className="flex min-w-0 items-center gap-3">
          <BrandLogo tone="white" className="h-9" />
          <span className="h-7 w-px flex-none bg-white/20" />
          <span className="min-w-0 leading-tight">
            <span className={`${display.className} block text-[15px] font-semibold`}>ข่าวประกาศ</span>
            <span className="block truncate text-[11px] text-white/55">FA Thailand Technical</span>
          </span>
        </Link>
        <HomeButton tone="dark" className="ml-auto" />
      </div>
    </header>
  );
}

export function NewsFooter() {
  return (
    <footer className="bg-[#04223a] px-4 py-10 text-white/60 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 text-xs">
        <span className="flex items-center gap-3">
          <BrandLogo tone="white" className="h-9" />
          <span className="max-w-xs leading-relaxed">ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</span>
        </span>
        <span>© {new Date().getFullYear()} FA Thailand Technical</span>
      </div>
    </footer>
  );
}
