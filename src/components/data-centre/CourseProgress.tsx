"use client";

import { Check } from "lucide-react";
import { store } from "@/lib/data-centre/catalog";
import { parseList, useLocal } from "./local";
import s from "./dkc.module.css";

// ความคืบหน้าของผู้เรียนในหลักสูตร (จากเบราว์เซอร์นี้) — แสดงบนการ์ดหลักสูตรในหน้าแรกและหน้ารุ่นอายุ
export function CourseProgress({ slug, total, tone = "mint" }: { slug: string; total: number; tone?: "mint" | "dark" }) {
  const watched = Math.min(parseList(useLocal(store.watched(slug))).length, total);
  const passed = useLocal(store.passed(slug));
  const dark = tone === "dark";
  return (
    <div>
      <p className={`flex items-center justify-between gap-3 text-sm font-semibold ${dark ? "text-white/85" : "text-dkc-ink"}`}>
        <span>
          ดูแล้ว <span className="face-display text-base">{watched}</span>/{total} วิดีโอ
        </span>
        {passed && (
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs ${dark ? "bg-dkc-mint text-dkc-ink" : "bg-dkc-ink text-dkc-mint"}`}>
            <Check className="h-3.5 w-3.5" />
            ผ่านแบบทดสอบแล้ว
          </span>
        )}
      </p>
      <div className={`mt-2 h-2 overflow-hidden rounded-full ${dark ? "bg-white/15" : "bg-dkc-ink/15"}`}>
        <div className={`${s.fill} h-full rounded-full ${dark ? "bg-dkc-mint" : "bg-dkc-ink"}`} style={{ width: `${(watched / total) * 100}%` }} />
      </div>
    </div>
  );
}
