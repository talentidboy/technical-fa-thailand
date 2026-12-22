"use client";

import { useEffect, useRef, useState } from "react";
import { ACADEMY_LEVELS, LEVEL_META, type AcademyLevel } from "@/lib/academy";
import { ACADEMY_CRITERIA, LEVEL_SUMMARY, criteriaCount } from "@/lib/academy/criteria";
import { Coin, LEVEL_TEXT } from "@/components/academy/PortalUi";
import { academyPoster } from "@/components/typefaces/academy";
import { TOPIC_ICON, TOPIC_TONE, type TopicTone } from "@/components/academy/ApplicationTopics";
import { Award, BookOpen, Check, ChevronLeft, ChevronRight, ClipboardList, FileCheck2, FileText, HeartPulse, Building2, ListChecks, Map as MapIcon, Send, ShieldCheck, Users, X } from "lucide-react";

// เก็บว่า "รับทราบ" แล้ว (ต่อเบราว์เซอร์) — ไม่ต้องเพิ่มคอลัมน์ในฐานข้อมูล · เปลี่ยนเวอร์ชันเมื่อเนื้อหาเปลี่ยนมาก
export const WELCOME_KEY = "fat-academy-welcome-v1";
const OPEN_EVENT = "academy-guide";

type Status = { academy: string; level: AcademyLevel | null; expires: string | null; openApplication: string | null };

// ปุ่มเปิดคำแนะนำอีกครั้ง (วางที่ใดก็ได้ในพอร์ทัล)
// labelClassName: ซ่อนข้อความบนจอแคบได้ (ชื่อปุ่มยังเป็น "คำแนะนำ" สำหรับโปรแกรมอ่านหน้าจอ)
export function GuideButton({ className = "", labelClassName = "" }: { className?: string; labelClassName?: string }) {
  return (
    <button type="button" aria-label="คำแนะนำ" title="คำแนะนำการใช้งาน" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className={className}>
      <BookOpen className="h-4 w-4 flex-none" />
      <span className={labelClassName}>คำแนะนำ</span>
    </button>
  );
}

// ===== กราฟิก =====

// เส้นทางพัฒนาอคาเดมี (พีระมิดตามสไลด์แนะนำของระบบเดิม): FAT Bronze → Silver → Gold → AFC 1–3 ดาว
function PathwayPyramid() {
  const tiers = [
    { t: "AFC Three-Star Academy", bg: "#0b1220", fg: "#ffd426", w: 62 },
    { t: "AFC Two-Star Academy", bg: "#16233d", fg: "#ffffff", w: 70 },
    { t: "AFC One-Star Academy", bg: "#24375c", fg: "#ffffff", w: 78 },
    { t: "FAT Gold Level Academy", bg: "#ffcd2e", fg: "#5c3d00", w: 85 },
    { t: "FAT Silver Level Academy", bg: "#dfe6ee", fg: "#334155", w: 92 },
    { t: "FAT Bronze Level Academy", bg: "#f47b3c", fg: "#4a1a04", w: 100 },
  ];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_7rem] items-stretch gap-3">
      <div className="flex flex-col items-center gap-1">
        {tiers.map((x) => (
          <div
            key={x.t}
            className="flex h-9 items-center justify-center whitespace-nowrap px-3 text-center text-[11px] font-bold sm:text-[13px]"
            style={{ width: `${x.w}%`, background: x.bg, color: x.fg, clipPath: "polygon(5% 0, 95% 0, 100% 100%, 0 100%)" }}
          >
            {x.t}
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1 text-[11px] font-semibold leading-tight">
        <span className="flex h-29 items-center rounded-lg border-l-4 border-[#0b1220] bg-slate-50 px-2 text-slate-600">มาตรฐาน AFC (ระดับเอเชีย)</span>
        <span className="flex h-29 items-center rounded-lg border-l-4 border-[#1e96dc] bg-[#e6f3fc] px-2 text-[#0b6cb0]">มาตรฐานสมาคมฯ (FAT) — เริ่มที่นี่</span>
      </div>
    </div>
  );
}

// ขั้นบันไดระดับ Bronze → Silver → Gold บนพื้นฟ้า (โทนเดียวกับแท่นในหน้าทำเนียบ)
function LevelStairs() {
  const steps: { l: AcademyLevel; h: string; tone: string; ink: string }[] = [
    { l: "BRONZE", h: "h-20", tone: "bg-white", ink: "text-[#0b1220]" },
    { l: "SILVER", h: "h-32", tone: "bg-[#0b1220]", ink: "text-white" },
    { l: "GOLD", h: "h-44", tone: "bg-white", ink: "text-[#0b1220]" },
  ];
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#1e96dc] px-4 pt-8 sm:px-8">
      <span aria-hidden className="absolute -left-10 -top-10 h-40 w-40 rounded-full border-4 border-dashed border-white/25" />
      <span aria-hidden className="absolute -right-6 top-6 h-24 w-24 rounded-full bg-white/15" />
      <div className="relative mx-auto flex max-w-md items-end justify-center gap-2">
        {steps.map(({ l, h, tone, ink }, i) => (
          <div key={l} className="flex flex-1 flex-col items-center">
            <span className="mb-1 rounded-lg bg-[#ffd426] px-2 py-0.5 text-[11px] font-bold text-[#0b1220] shadow-[2px_2px_0_#0b1220]">ขั้นที่ {i + 1}</span>
            <Coin level={l} className="w-14 drop-shadow-[0_6px_6px_rgba(11,18,32,0.25)] sm:w-16" />
            <div className={`mt-1 flex w-full flex-col items-center justify-start rounded-t-2xl pt-3 ${h} ${tone}`}>
              <span className={`${academyPoster.className} text-lg font-bold ${ink}`}>{LEVEL_META[l].label}</span>
              <span className={`text-[11px] ${i === 1 ? "text-white/70" : "text-slate-500"}`}>{criteriaCount(l)} เกณฑ์</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===== เนื้อหาแต่ละหน้า =====

const TONE_DEMO: { tone: TopicTone; text: string }[] = [
  { tone: "empty", text: "ยังไม่ได้กรอกข้อใดในหัวข้อนี้" },
  { tone: "partial", text: "กรอกไปแล้วบางข้อ ยังไม่ครบ" },
  { tone: "done", text: "กรอกครบทุกข้อแล้ว พร้อมส่ง" },
  { tone: "review", text: "ส่งแล้ว สมาคมฯ กำลังตรวจ" },
  { tone: "fix", text: "สมาคมฯ ขอข้อมูลเพิ่ม — เปิดอ่านความเห็นแล้วแก้" },
  { tone: "fail", text: "ไม่ผ่านเกณฑ์ข้อนั้น" },
  { tone: "pass", text: "ผ่านเกณฑ์ทุกข้อในหัวข้อนี้" },
];

const DOCS = [
  "โครงสร้างองค์กร / ผังผู้บริหาร",
  "แผนพัฒนานักกีฬาและแผนการฝึกประจำปี",
  "เอกสารงบประมาณประจำปี",
  "สัญญาจ้างและใบอนุญาตผู้ฝึกสอน",
  "รายชื่อทีมและนักกีฬาแต่ละรุ่น",
  "ตารางการแข่งขันที่เข้าร่วม",
  "ภาพถ่ายสนามและอุปกรณ์",
  "นโยบายคุ้มครองเยาวชน / การดูแลด้านการแพทย์",
];

export function AcademyWelcome({ status }: { status: Status }) {
  const [open, setOpen] = useState(false);
  // manual = เปิดเองจากปุ่ม "คำแนะนำ" → ปิดได้ · ครั้งแรก = ต้องอ่านจนจบแล้วกดรับทราบ
  const [manual, setManual] = useState(false);
  const [step, setStep] = useState(0);
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(WELCOME_KEY) === "1";
    } catch {}
    if (!seen) queueMicrotask(() => setOpen(true));
    const reopen = () => {
      setManual(true);
      setStep(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (manual) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, manual]);

  useEffect(() => {
    if (open) primary.current?.focus();
  }, [open, step]);

  if (!open) return null;

  const done = () => {
    try {
      localStorage.setItem(WELCOME_KEY, "1");
    } catch {}
    setOpen(false);
    setManual(false);
  };

  const slides: { title: string; body: React.ReactNode }[] = [
    {
      title: "ยินดีต้อนรับสู่ Academy Licensing",
      body: (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem] md:items-center">
          <div className="space-y-5">
            <p className="text-base leading-relaxed text-slate-600">
              ระบบรับรองมาตรฐานอคาเดมีฟุตบอลเยาวชนของสมาคมฟุตบอลแห่งประเทศไทยฯ — กรอกข้อมูลอคาเดมี ยื่นขอใบอนุญาต และติดตามผลการพิจารณาได้ในที่เดียว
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
                    <span className="block text-xs text-slate-500">ต่ออายุหรือขอเลื่อนระดับได้ที่เมนู “Academy Licensing”</span>
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-lg font-bold text-[#0b1220]">
                  {status.openApplication ? `มีใบสมัคร ${status.openApplication} ที่กำลังดำเนินการ` : "ยังไม่ได้สมัครใบอนุญาต"}
                  <span className="mt-1 block text-sm font-normal text-slate-500">
                    {status.openApplication ? "ทำต่อได้ที่เมนู “Academy Licensing”" : "คำแนะนำนี้บอกว่าใบอนุญาตคืออะไร ต้องเตรียมอะไร และสมัครอย่างไร"}
                  </span>
                </p>
              )}
            </div>
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <BookOpen className="h-4 w-4 text-[#1e96dc]" />
              เปิดอ่านคำแนะนำนี้อีกครั้งได้ทุกเมื่อที่ปุ่ม “คำแนะนำ” บนแถบเมนู
            </p>
          </div>
          <div className="hidden md:block">
            <LevelStairs />
          </div>
        </div>
      ),
    },
    {
      title: "ใบอนุญาตอคาเดมีคืออะไร",
      body: (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center">
          <div className="space-y-4 text-slate-600">
            <p className="text-base leading-relaxed">
              <b className="text-[#0b1220]">FA Thailand Academy Licensing</b> คือการรับรองจากสมาคมฯ ว่าอคาเดมีมีมาตรฐานการพัฒนานักฟุตบอลเยาวชนตามเกณฑ์ — ทั้งด้านองค์กร การฝึกสอน และการดูแลนักกีฬา
            </p>
            <ul className="space-y-2 text-sm">
              {[
                "มี 3 ระดับ: Bronze · Silver · Gold — เริ่มที่ระดับที่เหมาะกับอคาเดมี แล้วเลื่อนขึ้นได้",
                "ผ่านแล้วได้ใบอนุญาตและใบรับรอง ขึ้นทำเนียบและแผนที่บนเว็บสมาคมฯ",
                "ใบอนุญาตมีวันหมดอายุ — ต้องยื่นต่ออายุก่อนหมด",
                "เป็นขั้นแรกของเส้นทางสู่มาตรฐานอคาเดมีระดับ AFC",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 flex-none text-emerald-600" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-500">เส้นทางการพัฒนาอคาเดมี</p>
            <PathwayPyramid />
          </div>
        </div>
      ),
    },
    {
      title: "ระดับขั้นของอคาเดมี",
      body: (
        <div className="space-y-5">
          <LevelStairs />
          <ul className="grid gap-3 md:grid-cols-3">
            {[...ACADEMY_LEVELS].map((l, i) => (
              <li key={l} className="rounded-2xl p-4 ring-1 ring-slate-200">
                <p className="flex items-center gap-2 font-bold" style={{ color: LEVEL_TEXT[l] }}>
                  <Coin level={l} className="w-8" />
                  ขั้นที่ {i + 1} · {LEVEL_SUMMARY[l].title}
                </p>
                <p className="mt-1.5 text-sm text-slate-600">{LEVEL_SUMMARY[l].audience.th}</p>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      title: "แต่ละระดับต้องมีอะไรบ้าง",
      body: (() => {
        return (
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 text-sm">
              <thead>
                <tr>
                  <th className="w-[34%] pb-3 text-left text-xs font-semibold text-slate-500">ข้อกำหนดหลัก</th>
                  {[...ACADEMY_LEVELS].map((l) => (
                    <th key={l} className="pb-3">
                      <span className="flex flex-col items-center gap-1">
                        <Coin level={l} className="w-10" />
                        <span className="text-sm font-bold" style={{ color: LEVEL_TEXT[l] }}>
                          {LEVEL_META[l].label}
                        </span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { k: "หัวหน้าอคาเดมี", v: (l: AcademyLevel) => LEVEL_SUMMARY[l].head },
                  { k: "ผู้ฝึกสอน", v: (l: AcademyLevel) => LEVEL_SUMMARY[l].coaches },
                  { k: "ผู้ช่วยผู้ฝึกสอน", v: (l: AcademyLevel) => LEVEL_SUMMARY[l].assistants ?? "–" },
                  { k: "ทีม / นักกีฬา", v: (l: AcademyLevel) => LEVEL_SUMMARY[l].teams },
                  { k: "จำนวนเกณฑ์ที่ตรวจ", v: (l: AcademyLevel) => `${criteriaCount(l)} ข้อ` },
                ].map((r) => (
                  <tr key={r.k}>
                    <td className="py-2.5 font-medium text-slate-600">{r.k}</td>
                    {[...ACADEMY_LEVELS].map((l) => (
                      <td key={l} className="px-2 py-2.5 text-center font-semibold text-[#0b1220]">
                        {r.v(l)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="py-3 align-top font-medium text-slate-600">
                    สิ่งสำคัญอื่น ๆ
                    <span className="block text-xs font-normal text-slate-400">ตัวอย่างจากเกณฑ์ — รายละเอียดครบในใบสมัคร</span>
                  </td>
                  {[...ACADEMY_LEVELS].map((l) => (
                    <td key={l} className="px-2 py-3 align-top">
                      <ul className="space-y-1.5 text-left text-xs text-slate-700">
                        {LEVEL_SUMMARY[l].highlights.map((h) => (
                          <li key={h} className="flex gap-1.5">
                            <Check className="mt-0.5 h-3.5 w-3.5 flex-none text-emerald-600" />
                            {h}
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        );
      })(),
    },
    {
      title: "สิ่งที่สมาคมฯ ตรวจ: 3 หมวด 20 หัวข้อ",
      body: (
        <div className="grid gap-4 md:grid-cols-3">
          {ACADEMY_CRITERIA.map((cat, i) => {
            const CatIcon = [Building2, ListChecks, HeartPulse][i] ?? ClipboardList;
            return (
              <div key={cat.no} className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
                <p className="flex items-center gap-2 bg-[#0b1220] px-4 py-3 text-sm font-bold text-white">
                  <span className="flex h-6 w-6 flex-none items-center justify-center rounded-md bg-[#ffd426] text-xs text-[#0b1220]">{cat.no}</span>
                  <CatIcon className="h-4 w-4 text-[#ffd426]" />
                  {cat.th}
                </p>
                <ul className="space-y-1.5 p-3">
                  {cat.subs.map((sub) => {
                    const Icon = TOPIC_ICON[sub.code] ?? ClipboardList;
                    return (
                      <li key={sub.code} className="flex items-center gap-2.5 text-sm">
                        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#e6f3fc] text-[#0b6cb0]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-medium text-[#0b1220]">{sub.th}</span>
                        <span className="truncate text-xs text-slate-400">{sub.en}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      ),
    },
    {
      title: "ขั้นตอนการสมัคร และเอกสารที่ควรเตรียม",
      body: (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <ol className="space-y-3">
            {[
              { icon: Users, t: "กรอกข้อมูลอคาเดมี บุคลากร และทีม", d: "ระบบใช้ตรวจบางเกณฑ์ให้อัตโนมัติ เช่น ใบอนุญาตผู้ฝึกสอน จำนวนทีม" },
              { icon: Award, t: "กดเมนู “Academy Licensing” แล้วเลือกระดับ", d: "การ์ดแต่ละระดับบอกว่าต้องมีอะไรบ้าง" },
              { icon: FileCheck2, t: "กรอกทีละหัวข้อจนครบ 100%", d: "แต่ละข้อมีป้ายบอกว่าต้องกรอกข้อมูลหรือแนบไฟล์ — ต้องครบทุกข้อจึงจะส่งได้ บันทึกไว้ทำต่อภายหลังได้" },
              { icon: Send, t: "ส่งใบสมัคร แล้วรอสมาคมฯ ตรวจ", d: "ถ้ามีข้อต้องแก้ จะแจ้งรายข้อ — แก้แล้วส่งฉบับแก้ไขกลับมา" },
              { icon: ShieldCheck, t: "อนุมัติ → ได้ใบอนุญาตและขึ้นทำเนียบ", d: "ได้รับแจ้งเตือนในพอร์ทัลและอีเมล" },
            ].map(({ icon: Icon, t, d }, i) => (
              <li key={t} className="flex gap-3">
                <span className={`${academyPoster.className} flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-[#0b1220] text-base font-bold text-[#ffd426]`}>{i + 1}</span>
                <span className="min-w-0 pt-0.5">
                  <span className="flex items-center gap-1.5 font-bold text-[#0b1220]">
                    <Icon className="h-4 w-4 flex-none text-[#1e96dc]" />
                    {t}
                  </span>
                  <span className="block text-sm text-slate-500">{d}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="rounded-2xl bg-[#f4f8fc] p-5 ring-1 ring-[#cde6f7]">
            <p className="flex items-center gap-2 font-bold text-[#0b1220]">
              <FileText className="h-5 w-5 text-[#1e96dc]" />
              เอกสารที่ควรเตรียมไว้
            </p>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {DOCS.map((d) => (
                <li key={d} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 flex-none text-emerald-600" />
                  {d}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-500">แนบได้ทั้ง PDF รูปภาพ และไฟล์ Office</p>
          </div>
        </div>
      ),
    },
    {
      title: "สีในหน้าใบสมัครหมายถึงอะไร",
      body: (
        <div className="space-y-5">
          <p className="text-slate-600">ทุกหัวข้อในใบสมัครมีป้ายสีบอกสถานะ — ดูได้ทันทีว่าหัวข้อไหนเสร็จแล้ว หัวข้อไหนต้องทำต่อ</p>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {TONE_DEMO.map(({ tone, text }) => (
              <li key={tone} className="flex items-center gap-3 rounded-2xl p-3 ring-1 ring-slate-200">
                <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl ${TOPIC_TONE[tone].icon}`}>
                  <ClipboardList className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${TOPIC_TONE[tone].chip}`}>{TOPIC_TONE[tone].label}</span>
                  <span className="mt-0.5 block text-sm text-slate-600">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="flex items-center gap-2 rounded-2xl bg-[#fff8d6] p-4 text-sm text-[#5c4a00]">
            <MapIcon className="h-5 w-5 flex-none" />
            พร้อมแล้ว กด “รับทราบ” แล้วเริ่มจากการ์ด “ข้อมูลอคาเดมี” ในหน้าภาพรวม หรือปุ่ม “Academy Licensing” บนแถบเมนู
          </p>
        </div>
      ),
    },
  ];
  const last = step === slides.length - 1;
  const s = slides[step];

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-[#0b1220]/70 p-3 sm:p-6" onClick={manual ? () => setOpen(false) : undefined}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex flex-none items-center justify-between gap-4 bg-[#1e96dc] px-6 py-4 text-[#0b1220] sm:px-8">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0b1220]/70">คำแนะนำการใช้งาน Academy Licensing</p>
            <h2 id="welcome-title" className={`${academyPoster.className} truncate text-xl font-bold sm:text-2xl`}>
              {s.title}
            </h2>
          </div>
          <span className="flex flex-none items-center gap-3">
            <span className="hidden gap-1.5 sm:flex" aria-label={`หน้า ${step + 1} จาก ${slides.length}`}>
              {slides.map((_, i) => (
                <button key={i} type="button" onClick={() => setStep(i)} aria-label={`ไปหน้า ${i + 1}`} className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-[#0b1220]" : "w-2 bg-[#0b1220]/25 hover:bg-[#0b1220]/50"}`} />
              ))}
            </span>
            {manual && (
              <button type="button" onClick={() => setOpen(false)} aria-label="ปิดคำแนะนำ" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[#0b1220]/10">
                <X className="h-5 w-5" />
              </button>
            )}
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:min-h-104 sm:px-8">{s.body}</div>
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
