"use client";

import { useEffect, useState, useTransition } from "react";
import { AlertCircle, Loader2, Trash2, X } from "lucide-react";
import { btn, inputCls } from "@/components/admin/ui";
import { POS_LIST } from "@/lib/fa-cms/nt";
import type { PlayerInput, PlayerRow } from "@/app/fa-admin/nt-actions";
import { ImageInput } from "../FieldInputs";

type Res = { ok: true; player: PlayerRow } | { ok: false; error: string };

// หน้าต่างกรอกข้อมูลนักฟุตบอล (เพิ่มคนใหม่ / แก้ข้อมูล) — ใช้ทั้งหน้าฐานข้อมูลนักฟุตบอลและหน้ารอบเรียกตัว
// มีแค่ช่องที่หน้าเว็บใช้ · ชื่อช่องเดียวที่ต้องกรอก
export function PlayerForm({
  title,
  initial,
  showGender,
  submitLabel = "บันทึก",
  onSubmit,
  onDelete,
  onClose,
}: {
  title: string;
  initial: Partial<PlayerRow> & { gender: string };
  showGender: boolean;
  submitLabel?: string;
  onSubmit: (input: PlayerInput) => Promise<Res>;
  onDelete?: () => Promise<{ ok: true } | { ok: false; error: string }>;
  onClose: () => void;
}) {
  const [v, setV] = useState({
    name: initial.name ?? "",
    nameEn: initial.nameEn ?? "",
    gender: initial.gender === "F" ? "F" : "M",
    pos: initial.pos ?? "",
    dob: initial.dob ?? "",
    club: initial.club ?? "",
    caps: initial.caps != null ? String(initial.caps) : "",
    goals: initial.goals != null ? String(initial.goals) : "",
  });
  const [photo, setPhoto] = useState<{ src: string; size: [number, number] | null; cut: boolean } | null>(initial.photo ? { src: initial.photo, size: null, cut: !!initial.cut } : null);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, pending]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    start(async () => {
      const res = await onSubmit({
        id: initial.id,
        name: v.name,
        nameEn: v.nameEn || null,
        gender: v.gender as "M" | "F",
        pos: v.pos || null,
        dob: v.dob || null,
        club: v.club || null,
        caps: v.caps === "" ? null : Number(v.caps),
        goals: v.goals === "" ? null : Number(v.goals),
        photo,
      });
      if (!res.ok) setErr(res.error);
    });
  };

  const remove = () => {
    if (!onDelete || !window.confirm(`ลบ ${v.name || "นักฟุตบอลคนนี้"} ออกจากฐานข้อมูล?\nชื่อจะหายจากทุกรอบเรียกตัวที่เคยติดด้วย`)) return;
    start(async () => {
      const res = await onDelete();
      if (!res.ok) setErr(res.error);
    });
  };

  const label = "flex flex-col gap-1.5 text-sm font-medium text-slate-700";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && !pending && onClose()}>
      <form onSubmit={submit} className="w-full max-w-xl rounded-2xl bg-white shadow-xl" role="dialog" aria-modal="true" aria-label={title}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="ปิด" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          <ImageInput
            shape="face"
            value={photo?.src ?? null}
            onChange={(src, info) => setPhoto(src ? { src, size: info ? [info.w, info.h] : null, cut: !!info?.cut } : null)}
            hint="รูปหน้าตรง หรือ PNG พื้นโปร่งใส (ตัดพื้นหลังแล้ว) จะได้ภาพตัวนักเตะแบบเต็มตัวบนหน้าทีม"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={`${label} sm:col-span-2`}>
              <span>
                ชื่อ-นามสกุล <span className="text-red-500">*</span>
              </span>
              <input value={v.name} onChange={set("name")} required autoFocus className={inputCls} placeholder="ชื่อภาษาไทย" />
            </label>
            <label className={`${label} sm:col-span-2`}>
              ชื่อภาษาอังกฤษ
              <input value={v.nameEn} onChange={set("nameEn")} className={inputCls} placeholder="เช่น Chanathip Songkrasin" />
            </label>
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">ตำแหน่ง</legend>
            <div className="flex flex-wrap gap-2">
              {POS_LIST.map((p) => (
                <button key={p.value} type="button" onClick={() => setV((x) => ({ ...x, pos: x.pos === p.value ? "" : p.value }))} aria-pressed={v.pos === p.value} className={`h-10 rounded-lg border px-4 text-sm font-medium transition-colors ${v.pos === p.value ? "border-[#04223a] bg-[#04223a] text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`}>
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              วันเกิด
              <input type="date" value={v.dob} onChange={set("dob")} className={inputCls} />
            </label>
            <label className={label}>
              สโมสรปัจจุบัน
              <input value={v.club} onChange={set("club")} className={inputCls} />
            </label>
            <label className={label}>
              ลงเล่นทีมชาติ (นัด)
              <input type="number" min={0} inputMode="numeric" value={v.caps} onChange={set("caps")} className={inputCls} />
            </label>
            <label className={label}>
              ยิงประตูให้ทีมชาติ
              <input type="number" min={0} inputMode="numeric" value={v.goals} onChange={set("goals")} className={inputCls} />
            </label>
            {showGender && (
              <label className={label}>
                ประเภท
                <select value={v.gender} onChange={set("gender")} className={inputCls}>
                  <option value="M">ฟุตบอลชาย</option>
                  <option value="F">ฟุตบอลหญิง</option>
                </select>
              </label>
            )}
          </div>

          {err && (
            <p role="alert" className="flex items-start gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              {err}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-6 py-4">
          <button type="submit" disabled={pending} className={btn.primary}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitLabel}
          </button>
          <button type="button" onClick={onClose} disabled={pending} className={btn.ghost}>
            ยกเลิก
          </button>
          {onDelete && (
            <button type="button" onClick={remove} disabled={pending} className={`${btn.ghostDanger} ml-auto`}>
              <Trash2 className="h-4 w-4" />
              ลบนักฟุตบอล
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
