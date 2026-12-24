"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Merge, Trash2, X } from "lucide-react";
import { FEET, formatNationalId, posLabel, posLabels } from "@/lib/talent-id/constants";
import type { GridRow } from "@/lib/talent-id/players";
import { deleteOnePlayer, markNotDuplicate, mergePlayerRows } from "@/app/talent-id/manage/players/grid-actions";
import { T } from "./TidUi";

// หน้าต่างกลางจอของตารางนักกีฬา (ปิดด้วย X / Esc / แตะนอกกรอบ)
export function GridDialog({ open, onClose, title, wide, children }: { open: boolean; onClose: () => void; title: string; wide?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={title}
      className={`fixed inset-0 m-auto h-fit max-h-[calc(100svh-2rem)] ${wide ? "w-[min(calc(100vw-2rem),64rem)]" : "w-[min(calc(100vw-2rem),32rem)]"} overflow-y-auto rounded-2xl bg-tid-card p-0 text-tid-text backdrop:bg-black/50`}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="pt-2 text-lg font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="-mr-2 -mt-1 flex h-11 w-11 flex-none items-center justify-center rounded-lg text-tid-muted hover:bg-tid-hover hover:text-tid-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}

type Player = GridRow & { tables?: string[] };
const dmy = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${Number(iso.slice(0, 4)) + 543}` : "");
const label = (map: Record<string, string>, k: string | null) => (k ? (map[k] ?? k) : "");

// แถวที่เทียบกันในหน้าต่างรวม: [ชื่อ, ค่าที่แสดง, เติมจากคนอื่นได้ไหม]
const ROWS: [string, (p: Player) => string, boolean][] = [
  ["ชื่อ-นามสกุล", (p) => `${p.firstName} ${p.lastName}`, false],
  ["ชื่อเล่น", (p) => p.nickname ?? "", true],
  ["วันเกิด", (p) => dmy(p.dob), true],
  ["ปีเกิด (พ.ศ.)", (p) => (p.birthYear ? String(p.birthYear + 543) : ""), true],
  ["ตำแหน่ง", (p) => [p.position && posLabel(p.position), posLabels(p.position2)].filter(Boolean).join(" / "), true],
  ["เท้าถนัด", (p) => label(FEET, p.foot), true],
  ["ส่วนสูง / น้ำหนัก", (p) => [p.heightCm && `${p.heightCm} ซม.`, p.weightKg && `${p.weightKg} กก.`].filter(Boolean).join(" · "), true],
  ["สโมสร", (p) => p.club ?? "", true],
  ["โรงเรียน", (p) => p.school ?? "", true],
  ["จังหวัด", (p) => p.province ?? "", true],
  ["เบอร์โทร", (p) => p.phone ?? "", true],
  ["ผู้ปกครอง", (p) => [p.guardianName, p.guardianPhone].filter(Boolean).join(" · "), true],
  ["อีเมล", (p) => p.email ?? "", true],
  ["เลขบัตรประชาชน", (p) => (p.nationalId ? formatNationalId(p.nationalId) : ""), true],
  ["บัญชีเข้าสู่ระบบ", (p) => (p.login ? "มีบัญชี" : ""), true],
  ["อีเวนต์", (p) => (p.events ? `${p.events} อีเวนต์` : ""), true],
  ["รูป", (p) => (p.photo ? "มีรูป" : ""), true],
];

const filled = (p: Player) => ROWS.filter(([, get]) => get(p)).length;
// คนหลักที่แนะนำ: มีบัญชี › มีเลขบัตร › มีประวัติอีเวนต์ › กรอกครบกว่า › Player ID เก่ากว่า
export function suggestKeep(list: Player[]) {
  return [...list].sort((a, b) => +b.login - +a.login || +!!b.nationalId - +!!a.nationalId || b.events - a.events || filled(b) - filled(a) || a.code.localeCompare(b.code))[0]?.id;
}

// เทียบข้อมูลทีละช่อง เลือกคนหลัก (และเลือกได้ว่าจะรวมใครบ้าง) → ดูผลหลังรวมก่อนกด
export function MergePanel({ players, busy, onMerge, onDistinct }: { players: Player[]; busy: boolean; onMerge: (keep: number, drops: number[]) => void; onDistinct?: (ids: number[]) => void }) {
  const radio = useId();
  const [keep, setKeep] = useState(() => suggestKeep(players));
  const [include, setInclude] = useState(() => new Set(players.map((p) => p.id)));
  const chosen = players.filter((p) => include.has(p.id) || p.id === keep);
  const keeper = players.find((p) => p.id === keep);
  const others = chosen.filter((p) => p.id !== keep);
  const nids = new Set(chosen.map((p) => p.nationalId).filter(Boolean));
  const blocked = nids.size > 1 && !keeper?.nationalId;
  const result = (get: (p: Player) => string, fill: boolean) => {
    if (!keeper) return "";
    const own = get(keeper);
    return own || !fill ? own : (others.map(get).find(Boolean) ?? "");
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="overflow-x-auto rounded-xl border border-tid-line">
        <table className="w-full min-w-[40rem] border-collapse">
          <thead>
            <tr className="bg-tid-raised">
              <th className="w-36 border-b border-tid-line px-3 py-2.5 text-left text-xs font-medium text-tid-dim">เลือกคนหลัก</th>
              {players.map((p) => (
                <th key={p.id} className={`border-b border-l border-tid-line px-3 py-2.5 text-left align-top ${!include.has(p.id) && p.id !== keep ? "opacity-50" : ""}`}>
                  <label className="flex items-center gap-2 font-semibold">
                    <input type="radio" name={radio} className={T.check} checked={keep === p.id} onChange={() => setKeep(p.id)} />
                    <span className="font-mono text-xs">{p.code}</span>
                  </label>
                  {players.length > 2 && p.id !== keep && (
                    <label className="mt-1.5 flex items-center gap-2 text-xs font-normal text-tid-muted">
                      <input
                        type="checkbox"
                        className={T.check}
                        checked={include.has(p.id)}
                        onChange={() => {
                          const n = new Set(include);
                          if (n.has(p.id)) n.delete(p.id);
                          else n.add(p.id);
                          setInclude(n);
                        }}
                      />
                      รวมคนนี้ด้วย
                    </label>
                  )}
                  {p.tables?.length ? <p className="mt-1 text-[11px] font-normal text-tid-dim">{p.tables.join(" · ")}</p> : null}
                </th>
              ))}
              <th className="border-b border-l-2 border-l-tid-gold-line border-tid-line bg-tid-gold-wash px-3 py-2.5 text-left text-xs font-semibold text-tid-gold-ink">ผลหลังรวม</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([name, get, fill]) => {
              const values = players.map(get);
              const differ = new Set(values.filter(Boolean).map((v) => v.replace(/[\s\-.]/g, ""))).size > 1;
              return (
                <tr key={name}>
                  <th className="border-b border-tid-line-soft px-3 py-2 text-left text-xs font-medium text-tid-muted">{name}</th>
                  {players.map((p, i) => (
                    <td
                      key={p.id}
                      className={`border-b border-l border-tid-line-soft px-3 py-2 ${p.id === keep ? "font-semibold" : "text-tid-text-3"} ${!include.has(p.id) && p.id !== keep ? "opacity-50" : ""} ${differ && values[i] ? "bg-tid-callout" : ""}`}
                    >
                      {values[i] || <span className="text-tid-faint">—</span>}
                    </td>
                  ))}
                  <td className="border-b border-l-2 border-l-tid-gold-line border-tid-line-soft bg-tid-gold-wash/40 px-3 py-2 font-semibold">
                    {result(get, fill) || <span className="font-normal text-tid-faint">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="leading-relaxed text-tid-muted">
        ใช้ข้อมูลของคนหลักเป็นหลัก ช่องที่คนหลักว่างจะเติมจากคนอื่น (ช่องสีเหลืองอ่อน = ค่าไม่ตรงกัน ตรวจก่อนรวม) · อีเวนต์ คะแนนสเกาต์ และข้อมูลเดิมจาก Airtable ของทุกคนย้ายมาที่คนหลัก · Player ID ของคนอื่นถูกยกเลิก
      </p>
      {nids.size > 1 && (
        <p className="flex gap-2 rounded-lg border border-tid-callout-line bg-tid-callout px-3 py-2 text-tid-callout-text">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-none" />
          {blocked ? "มีเลขบัตรประชาชนต่างกัน — เลือกคนหลักเป็นคนที่เลขบัตรถูกต้อง" : "มีเลขบัตรประชาชนต่างกัน — ใช้เลขบัตรและบัญชีของคนหลัก บัญชีของคนอื่นจะถูกลบ ตรวจให้แน่ใจว่าเป็นคนเดียวกันจริง"}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || !keeper || !others.length || blocked}
          onClick={() =>
            keeper &&
            onMerge(
              keeper.id,
              others.map((p) => p.id),
            )
          }
          className={T.btn}
        >
          <Merge className="h-4 w-4" /> {busy ? "กำลังรวม…" : `รวม ${chosen.length} แถวเป็น ${keeper?.code ?? ""}`}
        </button>
        {onDistinct && (
          <button type="button" disabled={busy} onClick={() => onDistinct(players.map((p) => p.id))} className={T.btn2}>
            ไม่ใช่คนเดียวกัน
          </button>
        )}
      </div>
    </div>
  );
}

// กลุ่มที่อาจซ้ำ 1 กลุ่ม (หน้า "ตรวจข้อมูลซ้ำ") — รวม หรือยืนยันว่าไม่ใช่คนเดียวกัน แล้วกลุ่มจะหายจากรายการ
export function DuplicateGroupCard({ players, reasons }: { players: Player[]; reasons: string[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<{ ok: true; message: string } | { ok: false; error: string }>) => {
    setBusy(true);
    setError("");
    const res = await fn();
    setBusy(false);
    if (!res.ok) setError(res.error);
  };
  return (
    <section className={`${T.card} p-4 sm:p-5`}>
      <p className="mb-3 flex flex-wrap gap-1.5">
        {reasons.map((r) => (
          <span key={r} className="rounded-full bg-tid-gold-soft px-2.5 py-0.5 text-xs font-medium text-tid-gold-ink">
            {r}
          </span>
        ))}
      </p>
      <MergePanel players={players} busy={busy} onMerge={(keep, drops) => run(() => mergePlayerRows(keep, drops))} onDistinct={(ids) => run(() => markNotDuplicate(ids))} />
      {error && <p className="mt-3 rounded-lg bg-tid-red-soft px-3 py-2 text-sm text-tid-red">{error}</p>}
    </section>
  );
}

// ปุ่มลบในหน้าแฟ้มนักกีฬา (ยืนยันก่อนลบ)
export function DeletePlayerButton({ id, code, name, login, events }: { id: number; code: string; name: string; login: boolean; events: number }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${T.btnDanger} min-h-9 px-3 text-xs`}>
        <Trash2 className="h-4 w-4" /> ลบนักกีฬาคนนี้
      </button>
      <GridDialog open={open} onClose={() => setOpen(false)} title={`ลบ ${code} ${name}`}>
        <div className="space-y-4 text-sm">
          <p className="leading-relaxed text-tid-text-2">
            ลบแล้วกู้คืนไม่ได้ ข้อมูลที่หายไปด้วย: {login ? "บัญชีเข้าสู่ระบบ · " : ""}
            {events ? `ประวัติ ${events} อีเวนต์และคะแนนสเกาต์ · ` : ""}ข้อมูลเดิมจาก Airtable
            <br />
            ถ้าเป็นคนเดียวกันกับอีกคนในระบบ ให้ใช้ &ldquo;รวมเป็นคนเดียว&rdquo; ในหน้าฐานข้อมูลแทน
          </p>
          {error && <p className="rounded-lg bg-tid-red-soft px-3 py-2 text-tid-red">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              className={T.btnDanger}
              onClick={async () => {
                setBusy(true);
                const res = await deleteOnePlayer(id);
                setBusy(false);
                if (!res.ok) setError(res.error);
              }}
            >
              <Trash2 className="h-4 w-4" /> {busy ? "กำลังลบ…" : "ลบ"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className={T.btn2}>
              ยกเลิก
            </button>
          </div>
        </div>
      </GridDialog>
    </>
  );
}
