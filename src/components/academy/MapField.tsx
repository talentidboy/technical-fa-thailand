"use client";

import { useState } from "react";
import { ExternalLink, MapPin } from "lucide-react";
import { mapHref, mapPoint } from "@/lib/academy/map-link";
import { fieldClass } from "@/components/academy/AcademyShell";

// ตำแหน่งบน Google Maps: เปิดแผนที่ → ปักหมุด → วางลิงก์แชร์หรือพิกัดกลับมา (มีพิกัด = แสดงแผนที่ให้ตรวจ)
export function MapField({ name, id, initial }: { name: string; id: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const point = mapPoint(value);
  const href = value.trim() ? mapHref(value) : null;
  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id={id} name={name} value={value} onChange={(e) => setValue(e.target.value)} placeholder="วางลิงก์จาก Google Maps หรือพิกัด เช่น 13.7563, 100.5018" className={fieldClass} />
        <a
          href={href ?? "https://www.google.com/maps"}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-none items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0b6cb0] ring-1 ring-[#9fd0f0] hover:bg-[#e6f3fc]"
        >
          <MapPin className="h-4 w-4" />
          {href ? "เปิดตำแหน่งนี้" : "เปิด Google Maps"}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
      {value.trim() && !href ? (
        <p className="text-xs font-medium text-red-700">ต้องเป็นลิงก์จาก Google Maps หรือพิกัด เช่น 13.7563, 100.5018</p>
      ) : (
        <p className="text-xs text-slate-500">ใน Google Maps กดค้างที่ตำแหน่งเพื่อปักหมุด → กด “แชร์” → คัดลอกลิงก์มาวางที่นี่</p>
      )}
      {point && href && (
        <iframe
          title="แผนที่ตำแหน่งอคาเดมี"
          src={`https://maps.google.com/maps?q=${point[0]},${point[1]}&z=15&hl=th&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-56 w-full rounded-xl border-0 ring-1 ring-slate-200"
        />
      )}
    </div>
  );
}
