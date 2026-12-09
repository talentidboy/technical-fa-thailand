import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { HomeButton } from "@/components/ui/HomeButton";
import {
  DataCentreLogo,
  DataCentreLogoFull,
} from "@/components/brand/SectionLogos";
import s from "./dkc.module.css";

// แถบบนและท้ายหน้าของ Data Knowledge Center (ศูนย์ข้อมูลและบทความด้านเทคนิค)
// แถบบน: ปุ่มกลับหน้าแรกอยู่มุมขวาสุดเหมือนทุกหมวด · เส้นมิ้นต์ใต้แถบยาวตามระยะที่อ่านไปแล้ว

export function DkcHeader({
  links = [],
  actions,
}: {
  links?: { href: string; label: string }[];
  actions?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-dkc-ink/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link
          href="/training-centre"
          className="flex min-w-0 items-center gap-3"
        >
          <BrandLogo tone="navy" className="h-9" />
          <span className="h-7 w-px flex-none bg-dkc-ink/15" />
          <DataCentreLogo className="hidden h-10 sm:block" />
          <span className="min-w-0 leading-tight">
            <span className="face-display block truncate text-[13px] font-bold tracking-wide text-dkc-ink sm:text-[15px]">
              Data Knowledge Center
            </span>
            <span className="block truncate text-[11px] text-dkc-ink/60">
              ศูนย์ข้อมูลและบทความด้านเทคนิค
            </span>
          </span>
        </Link>
        {links.length > 0 && (
          <nav
            aria-label="เมนู Data Knowledge Center"
            className="hidden flex-1 items-center justify-center gap-1 text-sm font-medium md:flex"
          >
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`${s.chip} rounded-full border border-transparent px-4 py-1.5 text-dkc-ink/75`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        )}
        <div className="ml-auto flex flex-none items-center gap-2">
          {actions}
          <HomeButton />
        </div>
      </div>
      <span
        aria-hidden
        className={`${s.progress} absolute inset-x-0 -bottom-px h-0.75 bg-dkc-mint`}
      />
    </header>
  );
}

export function DkcFooter() {
  return (
    <footer className="mt-24 bg-dkc-ink text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-14 sm:px-6 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
          {/* โลโก้สีกรมท่า วางบนป้ายขาวให้เห็นชัดบนพื้นเทาถ่าน */}
          <span className="flex-none self-start rounded-2xl bg-white p-3">
            <DataCentreLogoFull className="h-24" />
          </span>
          <div>
            <p className="face-display text-4xl font-bold leading-none text-dkc-mint sm:text-5xl">
              Data Knowledge
              <br />
              Center
            </p>
            <p className="mt-4 text-sm text-white/70">
              ศูนย์ข้อมูลและบทความด้านเทคนิค · ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย
            </p>
          </div>
        </div>
        <nav
          aria-label="ลิงก์ท้ายหน้า"
          className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80"
        >
          <Link href="/training-centre#topics" className="hover:text-dkc-mint">
            หัวข้อเรียน
          </Link>
          <Link href="/training-centre#course" className="hover:text-dkc-mint">
            หลักสูตร U12
          </Link>
          <Link
            href="/training-centre#articles"
            className="hover:text-dkc-mint"
          >
            บทความ
          </Link>
          <Link href="/technical" className="hover:text-dkc-mint">
            หน้าแรกฝ่ายเทคนิค
          </Link>
        </nav>
      </div>
    </footer>
  );
}
