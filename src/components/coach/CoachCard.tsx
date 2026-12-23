"use client";

import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { btn } from "@/components/admin/ui";
import { display, levelTone } from "@/components/coach/CoachUi";
import type { CoachCardProps } from "@/lib/coach/card-data";

// พยัญชนะตัวแรกของชื่อ (ข้ามสระหน้า เ แ โ ใ ไ)
const coachInitialOf = (name: string) => name.replace(/^[เแโใไ]+/, "").charAt(0);

// บัตรประจำตัวผู้ฝึกสอน: โลโก้สมาคม · รูปคู่กับสีประจำระดับ · วันหมดอายุ · QR ตรวจสอบ
export function CoachCard({ name, nameEn, afcId, photoUrl, residence, level, levelLabel, certificateNo, issueDate, expireDate, status, qrDataUrl }: CoachCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      // ตัวแปลงการ์ดเป็นรูปโหลดตอนกดบันทึกเท่านั้น (ไม่อยู่ใน JavaScript ก้อนแรกของหน้า)
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 3 });
      const link = document.createElement("a");
      link.download = `coach-card-${afcId || name}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div ref={cardRef} className="w-full max-w-100 overflow-hidden rounded-3xl bg-white text-[#101d30] shadow-[0_1px_2px_rgba(16,29,48,.08),0_12px_32px_rgba(16,29,48,.12)]" style={{ fontFamily: "var(--font-thai)" }}>
        <div className="flex items-center justify-between gap-4 bg-[#031a2c] px-6 py-5 text-white">
          <BrandLogo tone="white" className="h-16" priority />
          <div className="text-right">
            <p className="text-[17px] font-semibold leading-tight">บัตรประจำตัวผู้ฝึกสอน</p>
            <p className={`${display.className} mt-1.5 text-[13px] leading-none tracking-wide text-white/80`}>COACH ID CARD</p>
          </div>
        </div>

        {/* รูปกับระดับติดกันเป็นแถบเดียวเต็มความกว้างบัตร */}
        <div className="flex h-52">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt="" className="h-full w-[46%] flex-none object-cover object-top" />
          ) : (
            <div className="flex h-full w-[46%] flex-none items-center justify-center bg-[#e9f0fb] text-6xl font-semibold text-[#11479e]">{coachInitialOf(name)}</div>
          )}
          <div className="flex min-w-0 flex-1 flex-col justify-between p-5 text-white" style={{ background: level ? levelTone(level).hex : "#475569" }}>
            <p className="text-sm font-medium">{levelLabel ? "ใบอนุญาตระดับ" : "ยังไม่มีใบอนุญาต"}</p>
            {levelLabel && <p className={`${display.className} break-words font-semibold leading-none ${levelLabel.length === 1 ? "text-[6.5rem]" : levelLabel.length <= 3 ? "text-6xl" : "text-2xl"}`}>{levelLabel}</p>}
          </div>
        </div>

        <div className="px-6 pt-5">
          <p className="text-2xl font-semibold leading-snug">{name}</p>
          {nameEn && nameEn !== name.toUpperCase() && <p className="mt-0.5 text-[15px] font-medium text-[#56637a]">{nameEn}</p>}
          {residence && <p className="mt-1 text-sm leading-snug text-[#56637a]">{residence}</p>}
        </div>

        <div className="flex items-end justify-between gap-4 px-6 pb-6 pt-5">
          <dl className="grid min-w-0 gap-3">
            {[
              ["AFC ID", afcId],
              ["เลขที่ใบอนุญาต", certificateNo],
              ["วันออกใบอนุญาต", issueDate],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[13px] leading-tight text-[#56637a]">{k}</dt>
                  <dd className="text-[15px] font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
          </dl>
          <div className="flex-none text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img width={120} height={120} src={qrDataUrl} alt="QR ตรวจสอบใบอนุญาต" className="h-30 w-30" />
            <p className="mt-1 text-[13px] text-[#56637a]">สแกนเพื่อตรวจสอบ</p>
          </div>
        </div>

        <div className={`flex items-center justify-between gap-3 border-t px-6 py-4 ${status === "expired" ? "border-red-200 bg-red-50 text-red-700" : "border-[#e3e8ef] bg-[#f4f6f9]"}`}>
          <p className="text-[15px] font-medium">{status === "expired" ? "บัตรหมดอายุแล้ว" : "บัตรหมดอายุ"}</p>
          <p className="text-xl font-semibold tabular-nums">{expireDate ?? "ไม่ระบุ"}</p>
        </div>
      </div>

      <button type="button" onClick={handleDownload} disabled={downloading} className={btn.primary}>
        <Download className="h-4 w-4" />
        {downloading ? "กำลังบันทึก..." : "บันทึกรูปภาพ"}
      </button>
    </div>
  );
}
