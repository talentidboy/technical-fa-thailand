import Link from "next/link";
import Image from "next/image";
import { h } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { CREST } from "@/components/changsuek/CsUi";

// ส่วนหัวของหน้า "ช้างศึก" ทุกหน้า: พื้นกรมท่า ขอบล่างโค้ง · ตราช้างศึกใหญ่ด้านขวา · เส้นแดง-ขาว-กรมท่าเล็กๆ แบบธงชาติ
export function CsHero({
  eyebrow,
  title,
  sub,
  crumbs = [],
  children,
}: {
  eyebrow: string;
  title: string;
  sub?: React.ReactNode;
  crumbs?: { href: string; label: string }[];
  children?: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden rounded-b-[2.5rem] bg-[#082941] text-white sm:rounded-b-[3.5rem]">
      <span
        aria-hidden
        className="absolute -left-24 -top-32 -z-10 h-96 w-96 rounded-full bg-[#D21F3C]/25 blur-3xl"
      />
      <span
        aria-hidden
        className="absolute -bottom-40 right-1/4 -z-10 h-96 w-96 rounded-full bg-[#9B8740]/20 blur-3xl"
      />
      <Image
        src={CREST}
        alt=""
        aria-hidden
        width={487}
        height={640}
        priority
        className="absolute -right-10 top-1/2 -z-10 hidden w-72 -translate-y-1/2 rotate-6 opacity-95 drop-shadow-2xl md:block lg:right-10 lg:w-80"
      />
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-8">
        <nav
          aria-label="เส้นทาง"
          className="flex flex-wrap items-center gap-2 text-xs text-white/60"
        >
          <Link
            href="/"
            className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20 hover:text-white"
          >
            หน้าแรก
          </Link>
          {crumbs.map((c) => (
            <span key={c.href} className="flex items-center gap-2">
              <span aria-hidden>/</span>
              <Link
                href={c.href}
                className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20 hover:text-white"
              >
                {c.label}
              </Link>
            </span>
          ))}
          <span aria-hidden>/</span>
          <span className="font-medium text-white">{title}</span>
        </nav>
        <div className="mt-10 max-w-3xl md:pr-72 lg:pr-0">
          <p
            className={`${fx.rise} flex items-center gap-3 text-sm font-medium text-[#CDBB7E]`}
          >
            <span
              aria-hidden
              className="flex h-1 w-10 overflow-hidden rounded-full"
            >
              <span className="flex-1 bg-[#D21F3C]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#2B5BA8]" />
            </span>
            {eyebrow}
          </p>
          <h1
            className={`${h} ${fx.rise} mt-3 text-4xl font-semibold leading-tight sm:text-6xl`}
            style={{ animationDelay: "80ms" }}
          >
            {title}
          </h1>
          {sub && (
            <div
              className={`${fx.rise} mt-4 max-w-2xl leading-relaxed text-white/75 sm:text-lg`}
              style={{ animationDelay: "140ms" }}
            >
              {sub}
            </div>
          )}
          {children && (
            <div
              className={`${fx.rise} mt-8`}
              style={{ animationDelay: "200ms" }}
            >
              {children}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
