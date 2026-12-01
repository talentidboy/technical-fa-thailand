"use client";

import { useEffect, useRef, useState } from "react";
import { ACADEMY_LEVELS, LEVEL_META, type AcademyLevel } from "@/lib/academy";
import { LEVEL_SUMMARY } from "@/lib/academy-criteria";
import { Coin, LEVEL_TEXT } from "@/components/academy/PortalUi";
import { academyPoster } from "@/components/typefaces/academy";
import { Award, Building2, ChevronLeft, ChevronRight, FileCheck2, HeartPulse, ListChecks, Map as MapIcon, Send, Shirt, ShieldCheck, Users } from "lucide-react";

// เก็บว่า "รับทราบ" แล้ว (ต่อเบราว์เซอร์) — ไม่ต้องเพิ่มคอลัมน์ในฐานข้อมูล · เปลี่ยนเวอร์ชันเมื่อเนื้อหาเปลี่ยนมาก
export const WELCOME_KEY = "fat-academy-welcome-v1";

type Status = { academy: string; level: AcademyLevel | null; expires: string | null; openApplication: string | null };

// หน้าต่างแนะนำระบบสำหรับอคาเดมีที่เข้ามาครั้งแรก (ตามสไลด์แนะนำของระบบเดิม)
// ไม่มีปุ่มปิด / กด Esc / คลิกพื้นหลังไม่ปิด — มีแค่ ย้อนกลับ · ถัดไป และหน้าสุดท้าย "รับทราบ"
export function AcademyWelcome({ status }: { status: Status }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(WELCOME_KEY) === "1";
    } catch {}
    // เปิดหลังหน้าโหลด (อ่าน localStorage ได้เฉพาะฝั่งเบราว์เซอร์)
    if (!seen) queueMicrotask(() => setOpen(true));
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const block = (e: KeyboardEvent) => e.key === "Escape" && e.preventDefault();
    window.addEventListener("keydown", block);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", block);
    };
  }, [open]);

  useEffect(() => {
    if (open) primary.current?.focus();
  }, [open, step]);

  if (!open) return null;

  const done = () => {
    try {
      localStorage.setItem(WELCOME_KEY, "1");
    } catch {}
    setOpen(false);
  };

  const slides = [
    {
      title: "ยินดีต้อนรับสู่ Academy Licensing",
      body: (
        <div className="space-y-5">
          <p className="text-base leading-relaxed text-slate-600">
            ระบบรับรองมาตรฐานอคาเดมีฟุตบอลเยาวชนของสมาคมฟุตบอลแห่งประเทศไทยฯ — ใช้กรอกข้อมูลอคาเดมี ยื่นขอใบอนุญาต และติดตามผลการพิจารณาได้ในที่เดียว
          </p>
          <div className="rounded-2xl bg-[#f4f8fc] p-5 ring-1 ring-[#cde6f7]">
            <p className="text-xs font-semibold text-slate-500">สถานะของ {status.academy}</p>
            {status.level ? (
              <div className="mt-2 flex items-center gap-3">
                <Coin level={status.level} className="w-12 flex-none" />
                <p className="text-sm text-slate-700">
                  มีใบอนุญาต{" "}
                  <span className="font-bold" style={{ color: LEVEL_TEXT[status.level] }}>
                    FAT {LEVEL_META[status.level].label}
                  </span>
                  {status.expires && <> · หมดอายุ {status.expires}</>}
                  <span className="block text-xs text-slate-500">ต่ออายุหรือขอเลื่อนระดับได้ที่เมนู “ใบสมัคร”</span>
                </p>
              </div>
            ) : (
              <p className="mt-2 text-lg font-bold text-[#0b1220]">
                {status.openApplication ? `มีใบสมัคร ${status.openApplication} ที่กำลังดำเนินการ` : "ยังไม่ได้สมัครใบอนุญาต"}
                <span className="mt-1 block text-sm font-normal text-slate-500">
                  {status.openApplication ? "ทำต่อได้ที่เมนู “ใบสมัคร”" : "ดูต่อว่าใบอนุญาตคืออะไร และต้องเตรียมอะไรบ้าง"}
                </span>
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "ใบอนุญาตอคาเดมีคืออะไร",
      body: (
        <div className="space-y-5">
          <p className="text-base leading-relaxed text-slate-600">
            เป็นการรับรองจากสมาคมฯ ว่าอคาเดมีมีมาตรฐานการพัฒนานักฟุตบอลเยาวชนตามเกณฑ์ ตรวจจาก 3 หมวด
          </p>
          <ul className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: Building2, t: "การจัดการและองค์กร", d: "ผู้บริหาร บุคลากร การเงิน สนาม ทีม" },
              { icon: ListChecks, t: "โปรแกรมการฝึกสอน", d: "แผนพัฒนา การฝึก การแข่งขัน การประเมิน" },
              { icon: HeartPulse, t: "สุขภาพและสวัสดิการ", d: "การแพทย์ สวัสดิการ การศึกษา การคุ้มครองเยาวชน" },
            ].map(({ icon: Icon, t, d }) => (
              <li key={t} className="rounded-2xl p-4 ring-1 ring-slate-200">
                <Icon className="h-6 w-6 text-[#1e96dc]" />
                <p className="mt-2 font-bold text-[#0b1220]">{t}</p>
                <p className="mt-0.5 text-xs text-slate-500">{d}</p>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-[#f4f8fc] p-4">
            {[...ACADEMY_LEVELS].map((l) => (
              <span key={l} className="flex items-center gap-2 text-sm font-bold" style={{ color: LEVEL_TEXT[l] }}>
                <Coin level={l} className="w-9" />
                {LEVEL_META[l].label}
              </span>
            ))}
            <span className="flex items-center gap-1.5 text-xs text-slate-500">
              <MapIcon className="h-4 w-4" />
              ผ่านแล้วขึ้นทำเนียบและแผนที่บนเว็บสมาคมฯ · มีอายุ ต้องต่ออายุ
            </span>
          </div>
        </div>
      ),
    },
    {
      title: "แต่ละระดับต้องมีอะไรบ้าง",
      body: (
        <ul className="grid gap-3 md:grid-cols-3">
          {[...ACADEMY_LEVELS].map((l) => {
            const s = LEVEL_SUMMARY[l];
            return (
              <li key={l} className="flex flex-col rounded-2xl p-4 ring-1 ring-slate-200">
                <span className="flex items-center gap-2">
                  <Coin level={l} className="w-10 flex-none" />
                  <span className="font-bold" style={{ color: LEVEL_TEXT[l] }}>
                    {s.title}
                  </span>
                </span>
                <p className="mt-2 text-xs text-slate-500">{s.audience.th}</p>
                <dl className="mt-3 space-y-1.5 text-sm">
                  {[
                    { icon: ShieldCheck, k: "หัวหน้าอคาเดมี", v: s.head },
                    { icon: Users, k: "ผู้ฝึกสอน", v: s.coaches + (s.assistants ? ` + ผู้ช่วย ${s.assistants}` : "") },
                    { icon: Shirt, k: "ทีม", v: s.teams },
                  ].map(({ icon: Icon, k, v }) => (
                    <div key={k} className="flex gap-2">
                      <Icon className="mt-0.5 h-4 w-4 flex-none text-slate-400" />
                      <span>
                        <dt className="inline text-slate-500">{k}: </dt>
                        <dd className="inline font-medium text-[#0b1220]">{v}</dd>
                      </span>
                    </div>
                  ))}
                </dl>
                <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  {s.highlights.slice(0, 3).map((h) => (
                    <li key={h} className="flex gap-1.5">
                      <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-[#1e96dc]" />
                      {h}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      ),
    },
    {
      title: "ขั้นตอนการสมัคร",
      body: (
        <ol className="space-y-3">
          {[
            { icon: Users, t: "กรอกข้อมูลอคาเดมี บุคลากร และทีม", d: "ระบบใช้ตรวจบางเกณฑ์ให้อัตโนมัติ เช่น ใบอนุญาตผู้ฝึกสอน จำนวนทีม" },
            { icon: Award, t: "เริ่มใบสมัคร แล้วเลือกระดับ", d: "Bronze · Silver · Gold — หน้าเลือกระดับบอกว่าแต่ละระดับต้องมีอะไร" },
            { icon: FileCheck2, t: "กรอกเอกสารทีละหัวข้อจนครบ 100%", d: "อธิบายและแนบเอกสารของแต่ละข้อ บันทึกไว้ทำต่อภายหลังได้" },
            { icon: Send, t: "ส่งใบสมัคร แล้วรอสมาคมฯ ตรวจ", d: "ถ้ามีข้อต้องแก้ จะแจ้งรายข้อ — แก้แล้วส่งฉบับแก้ไขกลับมา" },
            { icon: ShieldCheck, t: "อนุมัติ → ได้ใบอนุญาตและขึ้นทำเนียบ", d: "ได้รับแจ้งเตือนในพอร์ทัลและอีเมล" },
          ].map(({ icon: Icon, t, d }, i) => (
            <li key={t} className="flex gap-3">
              <span className={`${academyPoster.className} flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-[#0b1220] text-base font-bold text-[#ffd426]`}>{i + 1}</span>
              <span className="min-w-0 pt-0.5">
                <span className="flex items-center gap-1.5 font-bold text-[#0b1220]">
                  <Icon className="h-4 w-4 text-[#1e96dc]" />
                  {t}
                </span>
                <span className="block text-sm text-slate-500">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      ),
    },
  ];
  const last = step === slides.length - 1;
  const s = slides[step];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b1220]/70 p-3 sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex flex-none items-center justify-between gap-4 bg-[#1e96dc] px-6 py-4 text-[#0b1220] sm:px-8">
          <h2 id="welcome-title" className={`${academyPoster.className} text-xl font-bold sm:text-2xl`}>
            {s.title}
          </h2>
          <span className="flex flex-none gap-1.5" aria-label={`หน้า ${step + 1} จาก ${slides.length}`}>
            {slides.map((_, i) => (
              <span key={i} className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-[#0b1220]" : "w-2 bg-[#0b1220]/25"}`} />
            ))}
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:min-h-[22rem] sm:px-8">{s.body}</div>
        <div className="flex flex-none items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={() => setStep((n) => Math.max(0, n - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:invisible"
          >
            <ChevronLeft className="h-4 w-4" />
            ย้อนกลับ
          </button>
          <span className="text-xs text-slate-400">
            {step + 1} / {slides.length}
          </span>
          {last ? (
            <button ref={primary} type="button" onClick={done} className="inline-flex items-center gap-1.5 rounded-xl bg-[#ffd426] px-6 py-2.5 text-sm font-bold text-[#0b1220] hover:bg-[#ffe066]">
              รับทราบ
            </button>
          ) : (
            <button ref={primary} type="button" onClick={() => setStep((n) => n + 1)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1220] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1b2230]">
              ถัดไป
              <ChevronRight className="h-4 w-4 text-[#ffd426]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
