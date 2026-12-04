"use client";

import { useState, useSyncExternalStore } from "react";

// ตัวกรองหน้าเลือกทีม: เลือกประเภท · จำหมวดจาก #hash (ปุ่ม "เปลี่ยนทีม" กลับมาหมวดเดิม)
const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export type CsTeamItem = { key: string; cat: string; senior: boolean; node: React.ReactNode };

// ความกว้างของการ์ดบนจอใหญ่ (ตาราง 6 ช่อง): ชุดใหญ่ครึ่งแถว (เหลือใบเดียว = เต็มแถว) · ชุดอื่นแถวละ 3 และขยายใบท้ายไม่ให้แถวแหว่ง
function spanOf(list: CsTeamItem[], it: CsTeamItem) {
  if (it.senior) return list.filter((x) => x.senior).length === 1 ? "sm:col-span-2 lg:col-span-6" : "lg:col-span-3";
  const small = list.filter((x) => !x.senior);
  const n = small.length;
  const k = small.indexOf(it);
  if (n === 1) return "sm:col-span-2 lg:col-span-6";
  if ((n % 3 === 2 && k >= n - 2) || (n % 3 === 1 && k >= n - 4)) return "lg:col-span-3";
  return "lg:col-span-2";
}

export function CsTeamsFilter({ cats, items }: { cats: { key: string; label: string }[]; items: CsTeamItem[] }) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash.slice(1), () => "");
  const [picked, setPicked] = useState<string | null>(null);
  const want = picked ?? hash;
  const active = cats.some((c) => c.key === want) ? want : "all";
  const list = items.filter((it) => active === "all" || it.cat === active);
  return (
    <div>
      <div className="flex justify-center">
        <div role="tablist" aria-label="เลือกประเภททีม" className="flex max-w-full flex-wrap justify-center gap-1 rounded-[1.75rem] bg-white/5 p-1.5 ring-1 ring-white/10">
          {[{ key: "all", label: "ทุกทีม" }, ...cats].map((c) => (
            <button
              key={c.key}
              type="button"
              role="tab"
              aria-selected={c.key === active}
              onClick={() => {
                setPicked(c.key);
                window.history.replaceState(null, "", c.key === "all" ? window.location.pathname : `#${c.key}`);
              }}
              className={`min-h-11 flex-none whitespace-nowrap rounded-full px-4 text-sm font-semibold sm:px-6 ${c.key === active ? "bg-[#D21F3C] text-white" : "text-white/60 hover:text-white"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-6">
        {list.map((it) => (
          <li key={it.key} className={spanOf(list, it)}>
            {it.node}
          </li>
        ))}
      </ul>
    </div>
  );
}
