import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { display } from "@/components/typefaces/display";
import { pageMeta } from "@/lib/seo";

const base = pageMeta({ description: "สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์", path: "/" });
export const metadata = { ...base, title: "FA Thailand", openGraph: { ...base.openGraph, title: "FA Thailand" } };

// หน้าแรกของ FA Thailand (ทางเข้ารวมของสมาคมฯ) — ตอนนี้เป็นหน้าชั่วคราว รอดีไซน์จริง
// มีปุ่มเดียวไปหน้าแรกฝ่ายเทคนิค (/technical) · ภายหลังจะเพิ่มทางเข้าพอร์ทัลอื่น (ไทยลีก / ทีมชาติ) ที่นี่
export default function FaThailandHome() {
  return (
    <main className="relative isolate flex min-h-svh flex-col items-center justify-center overflow-hidden bg-[#04223a] px-6 text-center text-white">
      <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-amber-500 via-amber-300 to-amber-500" />
      <div className="absolute -bottom-48 left-1/2 -z-10 h-120 w-120 -translate-x-1/2 rounded-full bg-amber-400/10 blur-3xl" />

      <BrandLogo tone="white" className="h-20 sm:h-24" priority />
      <h1 className={`${display.className} mt-8 text-4xl font-semibold sm:text-5xl`}>FA Thailand</h1>
      <p className="mt-3 text-sm text-white/60 sm:text-base">สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในพระบรมราชูปถัมภ์</p>

      <Link
        href="/technical"
        className="group mt-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-400 px-7 text-sm font-semibold text-[#073c5e] shadow-[0_12px_30px_-12px_rgb(251_191_36/0.7)] transition-colors hover:bg-amber-300"
      >
        ฝ่ายเทคนิค · Technical
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </main>
  );
}
