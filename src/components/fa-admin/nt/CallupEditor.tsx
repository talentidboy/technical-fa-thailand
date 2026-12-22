"use client";
/* eslint-disable @next/next/no-img-element -- รูปตัวอย่างในหลังบ้าน */

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Loader2, Pencil, Plus, Search, Trash2, UserPlus, UserRound, X } from "lucide-react";
import { btn, inputCls } from "@/components/admin/ui";
import { POS_LIST } from "@/lib/fa-cms/nt";
import { addNewPlayerToNtCallup, addToNtCallup, deleteNtCallup, removeFromNtCallup, saveNtPlayer, setNtCallupEntry, updateNtCallup, type PlayerRow } from "@/app/fa-admin/nt-actions";
import { PlayerForm } from "./PlayerForm";
import { matches, norm } from "./PlayersBrowser";

export type CallupInfo = { id: number; team: string; title: string; startsOn: string; endsOn: string | null; venue: string | null; period: string; isLatest: boolean };
export type Entry = PlayerRow & { no: string | null; captain: string | null; entryClub: string | null };

// หน้ารอบเรียกตัว: พิมพ์ชื่อ → กด "เพิ่ม" (ไม่มีชื่อในฐานข้อมูล → กรอกข้อมูลคนใหม่แล้วเพิ่มในคราวเดียว)
// รายชื่อในรอบแบ่งตามตำแหน่ง · ใส่เบอร์เสื้อ/กัปตันได้ในแถว · กากบาท = เอาออกจากรอบ
export function CallupEditor({ callup, entries: initial, pool: initialPool, gender }: { callup: CallupInfo; entries: Entry[]; pool: PlayerRow[]; gender: "M" | "F" }) {
  const router = useRouter();
  const [entries, setEntries] = useState(initial);
  const [pool, setPool] = useState(initialPool);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [adding, setAdding] = useState<number | null>(null);
  const [form, setForm] = useState<{ mode: "new"; name: string } | { mode: "edit"; entry: Entry } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const inRound = useMemo(() => new Set(entries.map((e) => e.id)), [entries]);
  const results = useMemo(() => {
    const k = norm(q);
    if (!k) return [];
    return pool.filter((p) => matches(p, k)).slice(0, 8);
  }, [pool, q]);
  const exact = results.some((p) => norm(p.name) === norm(q));

  const add = async (p: PlayerRow) => {
    setErr("");
    setAdding(p.id);
    const res = await addToNtCallup(callup.id, p.id);
    setAdding(null);
    if (!res.ok) return setErr(res.error);
    setEntries((xs) => [...xs, { ...p, no: null, captain: null, entryClub: p.club }]);
    setQ("");
    searchRef.current?.focus();
    router.refresh();
  };

  const remove = async (e: Entry) => {
    if (!window.confirm(`เอา ${e.name} ออกจากรอบนี้?`)) return;
    setErr("");
    // เอาออกจากรายการทันที (ไม่ต้องรอเซิร์ฟเวอร์) — ไม่สำเร็จค่อยใส่กลับที่เดิมพร้อมข้อความ
    const at = entries.findIndex((x) => x.id === e.id);
    setEntries((xs) => xs.filter((x) => x.id !== e.id));
    const res = await removeFromNtCallup(callup.id, e.id);
    if (!res.ok) {
      setEntries((xs) => (xs.some((x) => x.id === e.id) ? xs : [...xs.slice(0, at), e, ...xs.slice(at)]));
      return setErr(res.error);
    }
    router.refresh();
  };

  const patchEntry = async (e: Entry, patch: { no?: string | null; captain?: string | null }) => {
    setErr("");
    // เบอร์เสื้อ/กัปตันเปลี่ยนบนจอทันที — ไม่สำเร็จค่อยคืนค่าเดิมของแถวที่เกี่ยว (แถวนี้ + คนที่เคยเป็นกัปตันแบบเดียวกัน)
    const before = new Map(entries.filter((x) => x.id === e.id || (patch.captain && x.captain === patch.captain)).map((x) => [x.id, x]));
    setEntries((xs) => xs.map((x) => (x.id === e.id ? { ...x, ...patch } : patch.captain && x.captain === patch.captain ? { ...x, captain: null } : x)));
    const res = await setNtCallupEntry(callup.id, e.id, patch);
    if (!res.ok) {
      setEntries((xs) => xs.map((x) => before.get(x.id) ?? x));
      return setErr(res.error);
    }
  };

  const groups = [...POS_LIST.map((p) => ({ key: p.value as string, label: p.label })), { key: "none", label: "ไม่ระบุตำแหน่ง" }]
    .map((g) => ({ ...g, list: entries.filter((e) => (g.key === "none" ? !POS_LIST.some((p) => p.value === e.pos) : e.pos === g.key)) }))
    .filter((g) => g.list.length > 0);

  return (
    <div className="space-y-8">
      <RoundInfo callup={callup} count={entries.length} />

      {/* ===== เพิ่มนักฟุตบอล ===== */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">เพิ่มนักฟุตบอลเข้ารอบนี้</h2>
        <p className="mt-1 text-sm text-slate-500">พิมพ์ชื่อแล้วกด “เพิ่ม” — ถ้าไม่มีชื่อในฐานข้อมูล (ติดทีมชาติครั้งแรก) กด “เพิ่มคนใหม่” แล้วกรอกข้อมูล</p>
        <label className="relative mt-4 block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="พิมพ์ชื่อนักฟุตบอล" aria-label="ค้นหานักฟุตบอลเพื่อเพิ่ม" autoComplete="off" className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0a4a75] focus:outline-none focus:ring-2 focus:ring-[#0a4a75]/15" />
        </label>

        {q.trim() && (
          <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
            {results.map((p) => {
              const already = inRound.has(p.id);
              return (
                <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                  <Face src={p.photo} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{p.name}</span>
                    <span className="block truncate text-xs text-slate-500">{[POS_LIST.find((x) => x.value === p.pos)?.label, p.club].filter(Boolean).join(" · ") || "—"}</span>
                  </span>
                  {already ? (
                    <span className="flex flex-none items-center gap-1 text-xs font-medium text-emerald-700">
                      <Check className="h-4 w-4" /> อยู่ในรอบแล้ว
                    </span>
                  ) : (
                    <button type="button" onClick={() => add(p)} disabled={adding !== null} className={btn.smallPrimary}>
                      {adding === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                      เพิ่ม
                    </button>
                  )}
                </li>
              );
            })}
            {!exact && (
              <li className="flex flex-wrap items-center gap-3 bg-slate-50 px-3 py-3">
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white ring-1 ring-slate-200">
                  <UserPlus className="h-4 w-4 text-slate-500" />
                </span>
                <span className="min-w-0 flex-1 text-sm text-slate-600">{results.length ? "ไม่ใช่คนในรายการ?" : `ไม่พบ “${q.trim()}” ในฐานข้อมูล`}</span>
                <button type="button" onClick={() => setForm({ mode: "new", name: q.trim() })} className={btn.small}>
                  <UserPlus className="h-3.5 w-3.5" />
                  เพิ่มคนใหม่ “{q.trim()}”
                </button>
              </li>
            )}
          </ul>
        )}
        {err && (
          <p role="alert" className="mt-3 flex items-center gap-1.5 text-sm text-red-600">
            <AlertCircle className="h-4 w-4" />
            {err}
          </p>
        )}
      </section>

      {/* ===== รายชื่อในรอบ ===== */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">รายชื่อในรอบนี้ ({entries.length} คน)</h2>
          {callup.isLatest && <p className="text-xs text-slate-500">เบอร์เสื้อและกัปตันแสดงบนรายชื่อชุดปัจจุบันของหน้าทีม</p>}
        </div>
        {entries.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">ยังไม่มีรายชื่อ — พิมพ์ชื่อในช่องด้านบนเพื่อเพิ่ม</p>
        ) : (
          <div className="mt-3 space-y-5">
            {groups.map((g) => (
              <div key={g.key} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <p className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">
                  {g.label} · {g.list.length} คน
                </p>
                <ol className="divide-y divide-slate-100">
                  {g.list.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
                      <Face src={e.photo} />
                      <span className="min-w-0 flex-1 basis-40">
                        <span className="block truncate text-sm font-medium text-slate-900">
                          {e.name}
                          {e.captain && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">{e.captain === "captain" ? "กัปตัน" : "รองกัปตัน"}</span>}
                        </span>
                        <span className="block truncate text-xs text-slate-500">{e.entryClub ?? e.club ?? "—"}</span>
                      </span>
                      <span className="flex flex-none items-center gap-2">
                        <NoInput value={e.no} onSave={(no) => patchEntry(e, { no })} />
                        <select value={e.captain ?? ""} onChange={(ev) => patchEntry(e, { captain: ev.target.value || null })} aria-label={`กัปตัน: ${e.name}`} className="h-8 rounded-md border border-slate-300 bg-white px-1.5 text-xs text-slate-700">
                          <option value="">ผู้เล่น</option>
                          <option value="captain">กัปตัน</option>
                          <option value="vice">รองกัปตัน</option>
                        </select>
                        <button type="button" onClick={() => setForm({ mode: "edit", entry: e })} aria-label={`แก้ข้อมูล ${e.name}`} title="แก้ข้อมูลนักฟุตบอล" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => remove(e)} aria-label={`เอา ${e.name} ออกจากรอบ`} title="เอาออกจากรอบ" className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                          <X className="h-4 w-4" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )}
      </section>

      {form && (
        <PlayerForm
          title={form.mode === "new" ? "เพิ่มนักฟุตบอลใหม่เข้ารอบนี้" : `แก้ข้อมูล ${form.entry.name}`}
          submitLabel={form.mode === "new" ? "บันทึกและเพิ่มเข้ารอบ" : "บันทึก"}
          initial={form.mode === "new" ? { name: form.name, gender } : form.entry}
          showGender={false}
          onClose={() => setForm(null)}
          onSubmit={async (input) => {
            if (form.mode === "new") {
              const res = await addNewPlayerToNtCallup(callup.id, input);
              if (res.ok) {
                setPool((xs) => [...xs, res.player]);
                setEntries((xs) => [...xs, { ...res.player, no: null, captain: null, entryClub: res.player.club }]);
                setQ("");
                setForm(null);
                router.refresh();
              }
              return res;
            }
            const res = await saveNtPlayer(input);
            if (res.ok) {
              setPool((xs) => xs.map((x) => (x.id === res.player.id ? res.player : x)));
              setEntries((xs) => xs.map((x) => (x.id === res.player.id ? { ...x, ...res.player } : x)));
              setForm(null);
              router.refresh();
            }
            return res;
          }}
        />
      )}
    </div>
  );
}

function Face({ src }: { src: string | null }) {
  return <span className="flex h-10 w-10 flex-none items-center justify-center overflow-hidden rounded-full bg-slate-100">{src ? <img src={src} alt="" width={40} height={40} decoding="async" className="h-full w-full object-cover object-top" loading="lazy" /> : <UserRound className="h-4 w-4 text-slate-300" />}</span>;
}

// ช่องเบอร์เสื้อ: บันทึกเมื่อออกจากช่อง (หรือกด Enter)
function NoInput({ value, onSave }: { value: string | null; onSave: (no: string | null) => void }) {
  const [v, setV] = useState(value ?? "");
  const commit = () => {
    const next = v.trim() || null;
    if (next !== (value ?? null)) onSave(next);
  };
  return (
    <label className="flex items-center gap-1 text-xs text-slate-500">
      เบอร์
      <input value={v} onChange={(e) => setV(e.target.value.replace(/[^\d]/g, "").slice(0, 3))} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()} inputMode="numeric" className="h-8 w-12 rounded-md border border-slate-300 bg-white px-2 text-center text-sm text-slate-900" />
    </label>
  );
}

// ข้อมูลรอบ (ชื่อรายการ วันที่ สถานที่) — กด "แก้ไข" เพื่อแก้ · ลบรอบได้จากที่นี่
function RoundInfo({ callup, count }: { callup: CallupInfo; count: number }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState({ title: callup.title, startsOn: callup.startsOn, endsOn: callup.endsOn ?? "", venue: callup.venue ?? "" });
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    start(async () => {
      const res = await updateNtCallup(callup.id, { title: v.title, startsOn: v.startsOn, endsOn: v.endsOn || null, venue: v.venue || null });
      if (!res.ok) return setErr(res.error);
      setEditing(false);
      router.refresh();
    });
  };
  const remove = () => {
    if (!window.confirm(`ลบรอบ “${callup.title}”?\nรายชื่อ ${count} คนในรอบนี้จะหายจากประวัติการเรียกตัว (ข้อมูลนักฟุตบอลยังอยู่)`)) return;
    start(async () => {
      const res = await deleteNtCallup(callup.id);
      if (!res.ok) return setErr(res.error);
      router.push(`/fa-admin/teams/${callup.team}`);
    });
  };

  if (!editing)
    return (
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="min-w-0">
          <p className="text-sm text-slate-500">
            {callup.period}
            {callup.venue ? ` · ${callup.venue}` : ""}
          </p>
          {callup.isLatest && <p className="mt-2 inline-flex rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">รอบล่าสุด — รายชื่อชุดนี้แสดงเป็นนักเตะชุดปัจจุบันบนหน้าทีม</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setEditing(true)} className={btn.secondary}>
            <Pencil className="h-4 w-4" />
            แก้ชื่อรายการ / วันที่
          </button>
          <button type="button" onClick={remove} disabled={pending} className={btn.ghostDanger}>
            <Trash2 className="h-4 w-4" />
            ลบรอบ
          </button>
        </div>
        {err && <p className="w-full text-sm text-red-600">{err}</p>}
      </div>
    );

  return <CallupFields value={v} onChange={setV} onSubmit={save} onCancel={() => setEditing(false)} pending={pending} error={err} submitLabel="บันทึก" />;
}

// ช่องกรอกข้อมูลรอบ (ใช้ตอนสร้างรอบใหม่และตอนแก้)
export function CallupFields({
  value: v,
  onChange,
  onSubmit,
  onCancel,
  pending,
  error,
  submitLabel,
  children,
}: {
  value: { title: string; startsOn: string; endsOn: string; venue: string };
  onChange: (v: { title: string; startsOn: string; endsOn: string; venue: string }) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel?: () => void;
  pending: boolean;
  error: string;
  submitLabel: string;
  children?: React.ReactNode;
}) {
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...v, [k]: e.target.value });
  const label = "flex flex-col gap-1.5 text-sm font-medium text-slate-700";
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <label className={label}>
        <span>
          รายการ / ภารกิจ <span className="text-red-500">*</span>
        </span>
        <input value={v.title} onChange={set("title")} required autoFocus placeholder="เช่น ฟีฟ่าเดย์ มี.ค. 2570 อุ่นเครื่องพบ ..." className={inputCls} />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={label}>
          <span>
            วันที่เริ่ม <span className="text-red-500">*</span>
          </span>
          <input type="date" value={v.startsOn} onChange={set("startsOn")} required className={inputCls} />
        </label>
        <label className={label}>
          วันที่สิ้นสุด
          <input type="date" value={v.endsOn} min={v.startsOn || undefined} onChange={set("endsOn")} className={inputCls} />
        </label>
        <label className={label}>
          สถานที่
          <input value={v.venue} onChange={set("venue")} placeholder="เช่น ราชมังคลากีฬาสถาน" className={inputCls} />
        </label>
      </div>
      {children}
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-sm text-red-600">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={btn.primary}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={pending} className={btn.ghost}>
            ยกเลิก
          </button>
        )}
      </div>
    </form>
  );
}
