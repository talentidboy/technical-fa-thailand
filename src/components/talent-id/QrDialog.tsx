"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { tf } from "./TidUi";

// QR แบบกดปุ่มแล้วเด้งขึ้นกลางจอ (ใหญ่ สแกนง่าย) · ปิดได้ด้วยปุ่ม X, ปุ่ม Esc หรือแตะนอกกรอบ
// svg สร้างฝั่งเซิร์ฟเวอร์ (qrcode) แล้วส่งมาเป็นข้อความ · ตัว QR อยู่บนพื้นขาวเสมอ เครื่องสแกนอ่านได้ทุกธีม
type QrContent = { svg: string; title: string; code?: string; note?: string };

export function QrDialog({ svg, title, code, note, open, onClose }: QrContent & { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={title}
      className="fixed inset-0 m-auto h-fit max-h-[calc(100svh-2rem)] w-[min(calc(100vw-2rem),24rem)] overflow-y-auto rounded-2xl bg-tid-card p-0 text-tid-text backdrop:bg-black/60"
    >
      <div className="p-5 text-center sm:p-6">
        <div className="flex items-start justify-between gap-3 text-left">
          <p className="pt-2 text-base font-semibold">{title}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="-mr-2 -mt-1 flex h-11 w-11 flex-none items-center justify-center rounded-lg text-tid-muted hover:bg-tid-hover hover:text-tid-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div data-qr className="mx-auto mt-3 w-full max-w-[300px] rounded-xl bg-white p-3 ring-1 ring-tid-line [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        {code && <p className={`${tf} mt-4 text-2xl font-bold tracking-wide`}>{code}</p>}
        {note && <p className="mt-2 text-sm leading-relaxed text-tid-muted">{note}</p>}
      </div>
    </dialog>
  );
}

// ปุ่ม + QR เด้งขึ้น (ใช้แทนการวาง QR ค้างไว้ในหน้า)
export function QrButton({ className, children, ...qr }: QrContent & { className: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      <QrDialog {...qr} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
