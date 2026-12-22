"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { inputCls } from "./ui";

// ช่องค้นหาข่าว: พิมพ์แล้วรายการเปลี่ยนเอง ไม่ต้องกดปุ่มค้นหา (คงแท็บและหมวดที่เลือกไว้ · กลับไปหน้าแรกของผลค้นหา)
export function NewsSearch({ initial }: { initial: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(initial);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (value: string, wait: number) => {
    setQ(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const u = new URLSearchParams(params);
      u.delete("page");
      if (value.trim()) u.set("q", value.trim());
      else u.delete("q");
      const s = u.toString();
      start(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
    }, wait);
  };

  return (
    <label className="relative block w-full sm:w-80">
      {pending ? <Loader2 className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 animate-spin text-adm-blue" /> : <Search className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-adm-faint" />}
      <input value={q} onChange={(e) => go(e.target.value, 350)} onKeyDown={(e) => e.key === "Enter" && go(q, 0)} placeholder="ค้นหาหัวข้อข่าว" aria-label="ค้นหาหัวข้อข่าว" autoComplete="off" className={`${inputCls} pl-11 pr-11`} />
      {q && (
        <button type="button" onClick={() => go("", 0)} aria-label="ล้างคำค้น" className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-lg text-adm-faint hover:text-adm-ink">
          <X className="h-4 w-4" />
        </button>
      )}
    </label>
  );
}
