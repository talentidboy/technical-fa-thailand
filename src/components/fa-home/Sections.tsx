"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { h } from "@/components/fa-home/ui";
import { Magnetic } from "@/components/fa-home/FaMotion";

// ===== แบบฟอร์มติดต่อ — ยังไม่มีระบบรับข้อความ: เปิดโปรแกรมอีเมลของผู้ส่งพร้อมข้อความที่กรอก ส่งถึงอีเมลสมาคมฯ =====
const TOPICS = ["สอบถามข้อมูลทั่วไป", "แคมเปญชุดแข่งขัน (Jersey Campaign)", "การอบรมและใบอนุญาตสโมสร", "ติดต่อฝ่ายประชาสัมพันธ์"];
const INPUT = "mt-1.5 h-12 w-full rounded-2xl border border-[#041627]/10 bg-[#F2F5F9] px-4 text-sm outline-none transition-[border-color,background-color,box-shadow] duration-300 focus:border-[#0C3A5D] focus:bg-white focus:shadow-[0_0_0_4px_rgb(227_196_107/0.35)]";

export function ContactForm({ email }: { email: string }) {
  const [sent, setSent] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const subject = `[${f.get("topic")}] ${f.get("name")}`;
        const body = `${f.get("message")}\n\n— ${f.get("name")} (${f.get("email")})`;
        window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        setSent(true);
      }}
      className="rounded-[2rem] bg-white p-6 ring-1 ring-[#041627]/5 shadow-[0_40px_70px_-45px_rgb(4_22_39/0.55)] sm:p-10"
    >
      <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#9B7F2E]">
        <span aria-hidden className="h-0.5 w-10 rounded-full bg-[#C9A94E]" />
        Online Form
      </p>
      <p className={`${h} mt-3 text-3xl font-bold text-[#041627] sm:text-4xl`}>ส่งข้อความถึงสมาคมฯ</p>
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
          ข้อความ <span className="text-[#9B7F2E]">*</span>
        </span>
        <textarea name="message" required rows={5} className={`${INPUT} h-auto resize-y py-3`} />
      </label>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Magnetic>
          <button type="submit" className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-[#041627] py-2 pl-6 pr-2 text-sm font-bold text-white transition-colors hover:bg-[#0C3A5D] active:scale-[0.97]">
            ส่งข้อความ
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E3C46B] text-[#041627] transition-transform duration-300 group-hover:rotate-[-30deg]">
              <Send className="h-4 w-4" />
            </span>
          </button>
        </Magnetic>
        <p className="text-xs text-slate-500">{sent ? "เปิดโปรแกรมอีเมลแล้ว — กดส่งในโปรแกรมอีเมลของคุณ" : `ข้อความจะถูกส่งผ่านอีเมลถึง ${email}`}</p>
      </div>
    </form>
  );
}

function Field({ label, name, type = "text", required }: { label: string; name: string; type?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">
        {label} {required && <span className="text-[#9B7F2E]">*</span>}
      </span>
      <input name={name} type={type} required={required} className={INPUT} />
    </label>
  );
}
