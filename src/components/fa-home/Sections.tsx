"use client";

import { useState } from "react";
import { Megaphone, Send } from "lucide-react";
import { NewsCard, h, type NewsCardItem } from "@/components/fa-home/ui";
import { CONTACT, NEWS_CATEGORIES } from "@/lib/fa-home";

// ===== หน้าข่าวสาร: ข่าวในระบบ + ข่าวจาก fathailand.org · กรองตามหมวด (แท็กของข่าวในระบบ) =====
export function NewsHub({ items }: { items: NewsCardItem[] }) {
  const [cat, setCat] = useState<string | null>(null);
  const shown = cat ? items.filter((n) => (n.tag ?? "").trim().toLowerCase() === cat.toLowerCase()) : items;
  return (
    <>
      <div role="tablist" aria-label="หมวดข่าว" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {[null, ...NEWS_CATEGORIES].map((k) => (
          <button
            key={k ?? "all"}
            type="button"
            role="tab"
            aria-selected={cat === k}
            onClick={() => setCat(k)}
            className={`min-h-10 flex-none rounded-full px-4 text-sm font-medium transition-colors ${cat === k ? "bg-[#0C3A5D] text-white" : "bg-white text-slate-600 ring-1 ring-black/5 hover:text-[#0C3A5D] hover:ring-[#0C3A5D]/30"}`}
          >
            {k ?? "ทั้งหมด"}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <div className="mt-8 flex items-center gap-3 rounded-3xl border-2 border-dashed border-[#0C3A5D]/15 px-6 py-10 text-sm text-slate-500">
          <Megaphone className="h-5 w-5 flex-none text-slate-300" />
          ยังไม่มีข่าวในหมวด {cat}
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {shown.map((n, i) => (
            <NewsCard key={n.key} n={n} priority={i < 3} />
          ))}
        </div>
      )}
    </>
  );
}

// ===== แบบฟอร์มติดต่อ — ยังไม่มีระบบรับข้อความ: เปิดโปรแกรมอีเมลของผู้ส่งพร้อมข้อความที่กรอก ส่งถึงอีเมลสมาคมฯ =====
const TOPICS = ["สอบถามข้อมูลทั่วไป", "แคมเปญชุดแข่งขัน (Jersey Campaign)", "การอบรมและใบอนุญาตสโมสร", "ติดต่อฝ่ายประชาสัมพันธ์"];
const INPUT = "mt-1.5 h-12 w-full rounded-2xl border border-[#0C3A5D]/15 bg-[#F6F4EE] px-4 text-sm outline-none transition-colors focus:border-[#0C3A5D] focus:bg-white";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const subject = `[${f.get("topic")}] ${f.get("name")}`;
        const body = `${f.get("message")}\n\n— ${f.get("name")} (${f.get("email")})`;
        window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        setSent(true);
      }}
      className="rounded-3xl bg-white p-6 ring-1 ring-black/5 shadow-[0_24px_48px_-34px_rgb(8_41_65/0.45)] sm:p-8"
    >
      <p className="flex items-center gap-3 text-sm font-medium text-[#7D6B2C]">
        <span aria-hidden className="h-px w-8 bg-[#9B8740]" />
        Online form
      </p>
      <p className={`${h} mt-2 text-2xl font-semibold text-[#0C3A5D]`}>แบบฟอร์มติดต่อ</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="ชื่อ – นามสกุล" name="name" required />
        <Field label="อีเมล" name="email" type="email" required />
      </div>
      <label className="mt-4 block">
        <span className="text-sm font-semibold">หัวข้อที่ติดต่อ</span>
        <select name="topic" className={INPUT}>
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="mt-4 block">
        <span className="text-sm font-semibold">
          ข้อความ <span className="text-[#7D6B2C]">*</span>
        </span>
        <textarea name="message" required rows={5} className={`${INPUT} h-auto resize-y py-3`} />
      </label>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="submit" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#0C3A5D] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#9B8740] hover:text-[#051A2B]">
          ส่งข้อความ <Send className="h-4 w-4" />
        </button>
        <p className="text-xs text-slate-500">{sent ? "เปิดโปรแกรมอีเมลแล้ว — กดส่งในโปรแกรมอีเมลของคุณ" : `ข้อความจะถูกส่งผ่านอีเมลถึง ${CONTACT.email}`}</p>
      </div>
    </form>
  );
}

function Field({ label, name, type = "text", required }: { label: string; name: string; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">
        {label} {required && <span className="text-[#7D6B2C]">*</span>}
      </span>
      <input name={name} type={type} required={required} className={INPUT} />
    </label>
  );
}
