"use client";

import { useState } from "react";
import { Paperclip } from "lucide-react";

const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

const pad = (n: string) => n.padStart(2, "0");

// วันเกิดแบบเลือก วัน / เดือน / ปี พ.ศ. — ช่องวันที่ของเบราว์เซอร์ขึ้นตามภาษาเครื่อง (มักเป็น mm/dd/yyyy ปี ค.ศ.)
// คนกรอกสลับวัน-เดือนหรือใส่ปี พ.ศ. ผิดช่องได้ง่าย ทั้งที่วันเกิดต้องตรงกับข้อมูลเดิมถึงจะยืนยันตัวตนผ่าน
// ส่งค่าเป็น YYYY-MM-DD (ปี ค.ศ.) ในช่องซ่อนชื่อ name — ฝั่งเซิร์ฟเวอร์อ่านแบบเดียวกับช่องวันที่เดิม
export function ThaiDateSelect({ name, required, defaultValue, selectClassName }: { name: string; required?: boolean; defaultValue?: string; selectClassName: string }) {
  const [y0 = "", m0 = "", d0 = ""] = (defaultValue ?? "").split("-");
  const [day, setDay] = useState(d0 ? String(Number(d0)) : "");
  const [month, setMonth] = useState(m0 ? String(Number(m0)) : "");
  const [year, setYear] = useState(y0);
  const [thisYear] = useState(() => new Date().getFullYear());

  const daysInMonth = year && month ? new Date(Number(year), Number(month), 0).getDate() : 31;
  const value = day && month && year && Number(day) <= daysInMonth ? `${year}-${pad(month)}-${pad(day)}` : "";
  const years = Array.from({ length: 91 }, (_, i) => thisYear - 10 - i);

  return (
    <div className="grid grid-cols-[4.75rem_minmax(0,1fr)_6.5rem] gap-2">
      <select aria-label="วันที่" required={required} value={day} onChange={(e) => setDay(e.target.value)} className={selectClassName}>
        <option value="">วัน</option>
        {Array.from({ length: daysInMonth }, (_, i) => (
          <option key={i + 1} value={String(i + 1)}>
            {i + 1}
          </option>
        ))}
      </select>
      <select aria-label="เดือน" required={required} value={month} onChange={(e) => setMonth(e.target.value)} className={selectClassName}>
        <option value="">เดือน</option>
        {MONTHS.map((m, i) => (
          <option key={m} value={String(i + 1)}>
            {m}
          </option>
        ))}
      </select>
      <select aria-label="ปี พ.ศ." required={required} value={year} onChange={(e) => setYear(e.target.value)} className={selectClassName}>
        <option value="">ปี พ.ศ.</option>
        {years.map((y) => (
          <option key={y} value={String(y)}>
            {y + 543}
          </option>
        ))}
      </select>
      <input type="hidden" name={name} value={value} />
    </div>
  );
}

// ช่องเลือกไฟล์ภาษาไทย — ปุ่มของเบราว์เซอร์ขึ้นตามภาษาเครื่อง ("Choose File / No file chosen") และเปลี่ยนข้อความไม่ได้
// ต้องวางไว้ใน <label> (กดตรงไหนของป้ายก็เปิดหน้าต่างเลือกไฟล์)
export function ThaiFileInput({ name, accept, required }: { name: string; accept?: string; required?: boolean }) {
  const [fileName, setFileName] = useState<string | null>(null);
  return (
    <span
      className="flex cursor-pointer items-center gap-3 min-h-11 rounded-xl border border-[#d3dae4] bg-white px-2 py-1.5 text-[15px] focus-within:border-adm-blue focus-within:ring-3 focus-within:ring-adm-blue/15 hover:border-[#b4bfce]"
    >
      <span className="inline-flex flex-none items-center gap-1.5 rounded-md bg-adm-tint px-3 py-1.5 text-sm font-medium text-adm-blue">
        <Paperclip className="h-4 w-4" />
        เลือกไฟล์
      </span>
      <span className={`min-w-0 truncate ${fileName ? "text-slate-800" : "text-slate-400"}`}>{fileName ?? "ยังไม่ได้เลือกไฟล์"}</span>
      <input name={name} type="file" accept={accept} required={required} className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)} />
    </span>
  );
}
