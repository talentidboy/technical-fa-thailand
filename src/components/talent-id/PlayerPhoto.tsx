"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { shrinkImage, UPLOAD_LIMIT_BYTES } from "@/lib/image-shrink";
import type { GridRow } from "@/lib/talent-id/players";
import { setPlayerPhoto } from "@/app/talent-id/manage/players/grid-actions";
import { setMyPhoto } from "@/app/talent-id/test-actions";
import { T } from "./TidUi";

// ใส่ / เปลี่ยน / เอารูปนักกีฬาออก — เลือกรูปแล้วบันทึกทันที (มือถือเปิดกล้องหรืออัลบั้มได้)
// id = เจ้าหน้าที่แก้รูปของนักกีฬาคนนั้น · ไม่ใส่ id = นักกีฬาแก้รูปของตัวเอง
export function PhotoButtons({ id, photo, onSaved }: { id?: number; photo: string | null; onSaved?: (row: GridRow) => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (file: File | null) => {
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      if (id) fd.set("id", String(id));
      if (file) {
        const small = await shrinkImage(file);
        if (small.size > UPLOAD_LIMIT_BYTES) throw new Error("รูปใหญ่เกิน 4MB — เลือกรูปที่เล็กกว่านี้");
        fd.set("photo", small);
      }
      if (id) {
        const res = await setPlayerPhoto(fd);
        if (!res.ok) throw new Error(res.error);
        if (onSaved) onSaved(res.row);
        else router.refresh();
      } else {
        const res = await setMyPhoto(fd);
        if (!res.ok) throw new Error(res.error);
        router.refresh();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกรูปไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="เลือกรูปนักกีฬา"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void send(file);
        }}
      />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className={`${T.btn2} w-full`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />} {busy ? "กำลังบันทึก…" : photo ? "เปลี่ยนรูป" : "อัปโหลดรูป"}
      </button>
      {photo && !busy && (
        <button
          type="button"
          onClick={() => confirm(id ? "เอารูปของนักกีฬาคนนี้ออก?" : "เอารูปของคุณออก?") && void send(null)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm text-tid-muted hover:bg-tid-hover hover:text-tid-red"
        >
          <Trash2 className="h-4 w-4" /> เอารูปออก
        </button>
      )}
      {error && (
        <p role="alert" className="text-center text-sm text-tid-red">
          {error}
        </p>
      )}
    </div>
  );
}

// เนื้อหาหน้าต่างรูปในตารางนักกีฬา
export function PhotoPanel({ row, onSaved }: { row: GridRow; onSaved: (row: GridRow) => void }) {
  return (
    <div className="mx-auto w-56 space-y-3">
      <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-xl bg-tid-raised text-sm text-tid-muted">
        {row.photo ? <Image src={row.photo} alt={`รูปของ ${row.firstName} ${row.lastName}`} fill sizes="224px" className="object-cover object-top" /> : "ยังไม่มีรูป"}
      </div>
      <PhotoButtons id={row.id} photo={row.photo} onSaved={onSaved} />
    </div>
  );
}
