import { display } from "@/components/typefaces/display";
import { CORE_LICENSE_PROGRESSION } from "@/lib/constants";
import { Check } from "lucide-react";

// ชิ้นส่วนดีไซน์ร่วมของศูนย์อบรมผู้ฝึกสอน (หน้าทางเข้า / หน้าโค้ช)
export { display };

// สีประจำระดับใบอนุญาต (สีทึบ ไม่ไล่เฉด) — ใช้ทั้งเส้นทางใบอนุญาต การ์ดใบอนุญาต และป้ายระดับ
export const LEVEL_TONE: Record<string, { hex: string }> = {
  G: { hex: "#64748b" },
  C: { hex: "#0369a1" },
  B: { hex: "#6d28d9" },
  A: { hex: "#c2410c" },
  PRO: { hex: "#a16207" },
};
export const levelTone = (level: string | null | undefined) => LEVEL_TONE[level ?? ""] ?? LEVEL_TONE.G;

// ป้ายระดับสี่เหลี่ยมสีประจำระดับ (อบรมทั่วไป = เทาเข้ม)
export function LevelTile({ level, size = "md", muted = false }: { level: string | null | undefined; size?: "md" | "lg"; muted?: boolean }) {
  return (
    <span
      className={`${display.className} flex flex-none items-center justify-center rounded-xl font-semibold leading-none text-white ${size === "lg" ? "h-16 w-16 text-3xl" : "h-12 w-12 text-xl"} ${(level ?? "").length > 1 ? (size === "lg" ? "text-xl!" : "text-sm!") : ""}`}
      style={{ background: muted ? "#94a3b8" : level ? levelTone(level).hex : "#475569" }}
    >
      {level ?? "GEN"}
    </span>
  );
}

// เส้นทางใบอนุญาต G → PRO แบบขั้นบันได (ชุดเดียวกับหน้า /coach-center): ระดับที่ผ่านแล้วเป็นสีเต็ม ระดับถัดไปมีกรอบสีน้ำเงิน ที่เหลือเป็นสีเทา
export function LicencePath({ current, next }: { current: string | null; next: string | null }) {
  const at = current ? CORE_LICENSE_PROGRESSION.indexOf(current) : -1;
  return (
    <ol className="flex items-end gap-1.5 sm:gap-2" aria-label="เส้นทางใบอนุญาต">
      {CORE_LICENSE_PROGRESSION.map((level, i) => {
        const done = i <= at;
        const isNext = level === next;
        return (
          <li
            key={level}
            aria-current={isNext ? "step" : undefined}
            className={`flex min-w-0 flex-1 flex-col justify-between rounded-xl p-2.5 sm:p-4 ${done ? "text-white" : isNext ? "bg-white text-adm-blue ring-2 ring-inset ring-adm-blue" : "bg-[#e6eaf0] text-adm-soft"}`}
            style={{ height: `${6 + i * 0.75}rem`, background: done ? levelTone(level).hex : undefined }}
          >
            <span className={`${display.className} text-xl font-semibold leading-none sm:text-3xl`}>{level}</span>
            <span className="flex items-center gap-1 text-[13px] font-medium leading-snug">
              {done && <Check className="hidden h-3.5 w-3.5 sm:block" strokeWidth={3} aria-hidden />}
              {done ? "ผ่านแล้ว" : isNext ? "ถัดไป" : <span className="sr-only">ยังไม่ถึง</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// บัตรใบอนุญาตดิจิทัล — พื้นสีทึบตามระดับ
export function LicenceCard({ level, name, certificateNo, expire, statusLabel }: { level: string; name: string; certificateNo: string | null; expire: string | null; statusLabel: string }) {
  return (
    <div className="flex aspect-[1.6/1] w-full flex-col rounded-2xl p-5 text-white" style={{ background: levelTone(level).hex }}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-white/90">ใบอนุญาตผู้ฝึกสอน</p>
        <span className="flex-none rounded-md bg-white px-2 py-0.5 text-[13px] font-semibold text-adm-ink">{statusLabel}</span>
      </div>
      <p className={`${display.className} mt-2 text-6xl font-semibold leading-none`}>{level}</p>
      <div className="mt-auto">
        <p className="truncate text-[15px] font-semibold">{name}</p>
        <p className="mt-0.5 flex justify-between gap-2 text-[13px] text-white/90">
          <span className="truncate tabular-nums">{certificateNo ?? "ไม่มีเลขที่ใบ"}</span>
          {expire && <span className="flex-none">หมดอายุ {expire}</span>}
        </p>
      </div>
    </div>
  );
}

// ข้อความแจ้งผลบนหน้า (บันทึกแล้ว / ผิดพลาด)
export function Notice({ tone, children }: { tone: "good" | "bad"; children: React.ReactNode }) {
  return (
    <p role={tone === "bad" ? "alert" : "status"} className={`rounded-xl px-4 py-3.5 text-[15px] font-medium ${tone === "good" ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>
      {children}
    </p>
  );
}
