import Image from "next/image";
import { CREST, h } from "./CsUi";
import fx from "./cs.module.css";
import { initialOf, type CoachRecord } from "@/lib/nt-coaches";

// ชิ้นส่วนของทำเนียบโค้ช (หน้ารวม + หน้ารายคน)

// แถบชนะ-เสมอ-แพ้ตามสัดส่วน
export function RecordBar({ r, className = "" }: { r: Pick<CoachRecord, "p" | "w" | "d" | "l">; className?: string }) {
  return (
    <span aria-hidden className={`flex h-1.5 overflow-hidden rounded-full bg-white/10 ${className}`}>
      <span className="bg-emerald-400" style={{ width: `${(r.w / r.p) * 100}%` }} />
      <span className="bg-slate-400" style={{ width: `${(r.d / r.p) * 100}%` }} />
      <span className="bg-[#FF4D63]" style={{ width: `${(r.l / r.p) * 100}%` }} />
    </span>
  );
}

// ภาพโค้ช (ไม่มีภาพ = อักษรแรกของชื่อ + ตราจางๆ)
export function CoachPhoto({ name, src, sizes, priority = false }: { name: string; src: string | null; sizes: string; priority?: boolean }) {
  return src ? (
    <Image src={src} alt={name} fill priority={priority} sizes={sizes} className={`object-cover object-top transition-transform duration-700 ${fx.ease} group-hover:scale-[1.04]`} />
  ) : (
    <span className="absolute inset-0 flex items-center justify-center">
      <Image src={CREST} alt="" aria-hidden width={487} height={640} className="absolute right-4 top-4 w-9 opacity-15" />
      <span aria-hidden className={`${h} flex h-20 w-20 items-center justify-center rounded-full bg-white/[0.07] text-4xl font-semibold text-white/60`}>
        {initialOf(name)}
      </span>
    </span>
  );
}
