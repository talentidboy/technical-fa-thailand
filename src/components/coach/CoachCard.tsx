"use client";

import { useRef, useState } from "react";
import { Download, Maximize2, X } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { btn } from "@/components/admin/ui";
import { display, levelTone } from "@/components/coach/CoachUi";
import type { CoachCardProps } from "@/lib/coach/card-data";

// พยัญชนะตัวแรกของชื่อ (ข้ามสระหน้า เ แ โ ใ ไ)
const coachInitialOf = (name: string) => name.replace(/^[เแโใไ]+/, "").charAt(0);

// บัตรจริงกว้าง 85.6 มม. สูง 54 มม. — ทุกขนาดบนบัตรเขียนเป็นมิลลิเมตร แล้วย่อขยายตามความกว้างที่แสดง
const mm = (n: number) => `${((n / 85.6) * 100).toFixed(3)}cqw`;

function Field({ label, value, size = 2.5, className = "" }: { label: string; value: string | null; size?: number; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-[#56637a]" style={{ fontSize: mm(1.8), lineHeight: 1.35 }}>
        {label}
      </dt>
      <dd className="font-semibold tabular-nums" style={{ fontSize: mm(size), lineHeight: 1.35 }}>
        {value || "-"}
      </dd>
    </div>
  );
}

// หน้าบัตร: หัวบัตร · รูปกับระดับใบอนุญาต · ข้อมูลยืนยันตัวตน · ใบอนุญาตกับวันหมดอายุ · QR
function CardFace({ card, faceRef }: { card: CoachCardProps; faceRef?: React.Ref<HTMLDivElement> }) {
  const { name, nameEn, afcId, photoUrl, level, levelLabel, certificateNo, issueDate, expireDate, status, qrDataUrl } = card;
  const expired = status === "expired";
  return (
    <div className="w-full" style={{ containerType: "inline-size" }}>
      <div ref={faceRef} className="flex flex-col overflow-hidden bg-white text-[#101d30]" style={{ height: mm(54), borderRadius: mm(3), fontFamily: "var(--font-thai)" }}>
        <div className="flex flex-none items-center justify-between bg-[#031a2c] text-white" style={{ height: mm(10.5), paddingInline: mm(3) }}>
          <div className="flex items-center" style={{ gap: mm(2.5) }}>
            <span className="block" style={{ height: mm(8) }}>
              <BrandLogo tone="white" className="h-full" priority />
            </span>
            <p className="font-semibold" style={{ fontSize: mm(3.3), lineHeight: 1.3 }}>
              บัตรประจำตัวผู้ฝึกสอน
            </p>
          </div>
          <p className={`${display.className} text-white/85`} style={{ fontSize: mm(2.6), lineHeight: 1 }}>
            COACH ID CARD
          </p>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* รูปกับระดับติดกันเป็นแถบเดียวเต็มความสูง */}
          <div className="flex flex-none flex-col" style={{ width: mm(24) }}>
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt={`รูปถ่ายของ ${name}`} className="w-full flex-none object-cover object-top" style={{ height: mm(31) }} />
            ) : (
              <div className="flex w-full flex-none items-center justify-center bg-[#e9f0fb] font-semibold text-[#11479e]" style={{ height: mm(31), fontSize: mm(12) }}>
                {coachInitialOf(name)}
              </div>
            )}
            <div className="flex min-h-0 flex-1 items-center justify-between text-white" style={{ background: level ? levelTone(level).hex : "#475569", paddingInline: mm(2.4), gap: mm(1.5) }}>
              <p className="flex-none font-medium" style={{ fontSize: mm(2), lineHeight: 1.35 }}>
                {levelLabel ? (
                  <>
                    ใบอนุญาต
                    <br />
                    ระดับ
                  </>
                ) : (
                  "ยังไม่มีใบอนุญาต"
                )}
              </p>
              {levelLabel && (
                <p className={`${display.className} min-w-0 break-words text-right font-semibold`} style={{ fontSize: mm(levelLabel.length === 1 ? 10 : levelLabel.length <= 3 ? 5.6 : 2.4), lineHeight: 1 }}>
                  {levelLabel}
                </p>
              )}
            </div>
          </div>

          <dl className="flex min-w-0 flex-1 flex-col justify-between" style={{ padding: `${mm(2)} ${mm(3)} ${mm(2.2)}` }}>
            <div className="flex items-start justify-between" style={{ gap: mm(3) }}>
              <div className="min-w-0">
                <Field label={card.idLabel} value={card.idNumber} size={3.2} />
                <div style={{ marginTop: mm(1.2) }}>
                  <dt className="sr-only">ชื่อ</dt>
                  <dd className="font-semibold" style={{ fontSize: mm(name.length > 30 ? 2.7 : name.length > 20 ? 3.3 : 4.2), lineHeight: 1.3 }}>
                    {name}
                  </dd>
                  {nameEn && nameEn !== name.toUpperCase() && (
                    <dd className="font-medium text-[#56637a]" style={{ fontSize: mm(nameEn.length > 26 ? 1.9 : 2.4), lineHeight: 1.3 }}>
                      {nameEn}
                    </dd>
                  )}
                </div>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="QR ตรวจสอบใบอนุญาต" className="flex-none" style={{ width: mm(14), height: mm(14), marginRight: mm(-0.6) }} />
            </div>
            <div className="grid grid-cols-[1.3fr_0.8fr_1fr]" style={{ gap: mm(2) }}>
              <Field label="เกิดวันที่" value={card.dob} size={2.3} />
              <Field label="เพศ" value={card.gender} size={2.3} />
              <Field label="สัญชาติ" value={card.nationality} size={2.3} />
            </div>
            <div>
              <dt className="text-[#56637a]" style={{ fontSize: mm(1.8), lineHeight: 1.35 }}>
                ที่อยู่
              </dt>
              <dd className="line-clamp-2 font-medium" style={{ fontSize: mm(2), lineHeight: 1.4 }}>
                {card.address ?? "-"}
              </dd>
            </div>
            <div className="flex justify-between whitespace-nowrap border-t border-[#e3e8ef]" style={{ paddingTop: mm(1.2), gap: mm(1) }}>
              <Field label="AFC ID" value={afcId} size={2.1} />
              <Field label="เลขที่ใบอนุญาต" value={certificateNo} size={2.1} />
              <Field label="วันออกใบอนุญาต" value={issueDate} size={2.1} />
              <Field label={expired ? "บัตรหมดอายุแล้ว" : "บัตรหมดอายุ"} value={expireDate ?? "ไม่ระบุ"} size={2.1} className={expired ? "text-red-700 [&_dt]:text-red-700" : ""} />
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

const openModal = (el: HTMLDialogElement | null) => {
  if (el && !el.open) el.showModal();
};

// บัตรประจำตัวผู้ฝึกสอนแนวนอน ขนาดสัดส่วนเดียวกับบัตรประชาชน · มือถือกดดูเต็มจอ (หมุนบัตรให้ตัวหนังสือใหญ่พออ่าน)
export function CoachCard(card: CoachCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      // ตัวแปลงการ์ดเป็นรูปโหลดตอนกดบันทึกเท่านั้น (ไม่อยู่ใน JavaScript ก้อนแรกของหน้า)
      const { toPng } = await import("html-to-image");
      // รูปกว้างราว 2,000 พิกเซลเสมอ ไม่ว่าจอจะเล็กแค่ไหน (พิมพ์ลงบัตรจริงได้คมชัด)
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2022 / cardRef.current.offsetWidth });
      const link = document.createElement("a");
      link.download = `coach-card-${card.afcId || card.name}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="w-full max-w-180 rounded-[3.5%/5.6%] shadow-[0_1px_2px_rgba(16,29,48,.08),0_12px_32px_rgba(16,29,48,.12)]">
        <CardFace card={card} faceRef={cardRef} />
      </div>

      <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        <button type="button" onClick={() => setFull(true)} className={`${btn.primary} sm:hidden`}>
          <Maximize2 className="h-4 w-4" />
          ดูเต็มจอ
        </button>
        <button type="button" onClick={handleDownload} disabled={downloading} className={`${btn.secondary} sm:hidden`}>
          <Download className="h-4 w-4" />
          {downloading ? "กำลังบันทึก..." : "บันทึกรูปภาพ"}
        </button>
        <button type="button" onClick={handleDownload} disabled={downloading} className={`${btn.primary} max-sm:hidden`}>
          <Download className="h-4 w-4" />
          {downloading ? "กำลังบันทึก..." : "บันทึกรูปภาพ"}
        </button>
      </div>

      {full && (
      <dialog ref={openModal} onClose={() => setFull(false)} aria-label="บัตรเต็มจอ" className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#031a2c] p-0">
        <div className="flex h-full w-full items-center justify-center overflow-hidden">
          <div className="w-[min(calc(100dvw-2rem),calc((100dvh-2rem)*1.585))] flex-none portrait:w-[min(calc(100dvh-8rem),calc((100dvw-1.5rem)*1.585))] portrait:rotate-90">
            <CardFace card={card} />
          </div>
        </div>
        <button type="button" onClick={() => setFull(false)} aria-label="ปิด" className="fixed right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#101d30]">
          <X className="h-5 w-5" />
        </button>
      </dialog>
      )}
    </div>
  );
}
