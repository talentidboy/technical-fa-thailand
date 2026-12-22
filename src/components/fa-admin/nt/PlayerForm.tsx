"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Loader2, Trash2, X } from "lucide-react";
import { Dialog, useFeedback } from "../Feedback";
import { btn, inputCls, labelCls } from "../ui";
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
  const { confirm } = useFeedback();
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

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

  const remove = async () => {
    if (!onDelete || !(await confirm({ title: `ลบ ${v.name || "นักฟุตบอลคนนี้"}?`, body: "ชื่อจะหายจากทุกรอบเรียกตัวที่เคยติดด้วย และกู้คืนไม่ได้", action: "ลบนักฟุตบอล", danger: true }))) return;
    start(async () => {
      const res = await onDelete();
      if (!res.ok) setErr(res.error);
    });
  };

  const label = `flex flex-col gap-1.5 ${labelCls}`;

  return (
    <Dialog label={title} onClose={() => !pending && onClose()} className="ml-auto mr-0 h-dvh max-h-none w-[min(32rem,100vw)] max-w-none">
      <form onSubmit={submit} className="flex h-full flex-col">
        <div className="flex h-18 flex-none items-center justify-between gap-3 border-b border-adm-line pl-6 pr-4">
          <h2 className="normal-case min-w-0 truncate text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="ปิด" className={btn.icon}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <ImageInput
            shape="face"
            value={photo?.src ?? null}
            onChange={(src, info) => setPhoto(src ? { src, size: info ? [info.w, info.h] : null, cut: !!info?.cut } : null)}
            hint="ใช้ PNG ที่ตัดพื้นหลังแล้ว จะได้ภาพเต็มตัวบนหน้าทีม"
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
            <legend className="mb-1.5 text-sm font-medium">ตำแหน่ง</legend>
            <div className="flex flex-wrap gap-2">
              {POS_LIST.map((p) => (
                <button key={p.value} type="button" onClick={() => setV((x) => ({ ...x, pos: x.pos === p.value ? "" : p.value }))} aria-pressed={v.pos === p.value} className={`h-11 rounded-xl px-4 text-[15px] font-medium transition-colors ${v.pos === p.value ? "bg-adm-blue text-white" : "bg-adm-bg text-adm-ink hover:bg-adm-tint"}`}>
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
            <p role="alert" className="flex items-start gap-1.5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              {err}
            </p>
          )}
        </div>

        <div className="flex flex-none flex-wrap items-center gap-2 border-t border-adm-line px-6 py-4">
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
              ลบ
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
