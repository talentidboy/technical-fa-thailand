"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CalendarDays, Check, Loader2, MapPin, Pencil, Plus, Search, Trash2, UserPlus, X } from "lucide-react";
import { useFeedback } from "../Feedback";
import { Chip, Face, btn, cardCls, inputCls, labelCls } from "../ui";
import { POS_LIST } from "@/lib/fa-cms/nt";
import { addNewPlayerToNtCallup, addToNtCallup, deleteNtCallup, removeFromNtCallup, saveNtPlayer, setNtCallupEntry, updateNtCallup, type PlayerRow } from "@/app/fa-admin/nt-actions";
import { PlayerForm } from "./PlayerForm";
import { matches, norm } from "./PlayersBrowser";

export type CallupInfo = { id: number; team: string; title: string; startsOn: string; endsOn: string | null; venue: string | null; period: string; isLatest: boolean };
export type Entry = PlayerRow & { no: string | null; captain: string | null; entryClub: string | null };

const SHOW = 30;

// หน้ารอบเรียกตัว: ซ้าย = รายชื่อในรอบแบ่งตามตำแหน่ง (เบอร์เสื้อ กัปตัน เอาออก) · ขวา = เลือกนักฟุตบอลจากฐานข้อมูล กดปุ่ม + เข้ารอบทันที
// ไม่มีชื่อในฐานข้อมูล → "เพิ่มคนใหม่" กรอกข้อมูลแล้วเข้ารอบในคราวเดียว · ทุกอย่างบันทึกทันที ไม่มีปุ่มบันทึกรวม
export function CallupEditor({ callup, entries: initial, pool: initialPool, gender }: { callup: CallupInfo; entries: Entry[]; pool: PlayerRow[]; gender: "M" | "F" }) {
  const { notify, confirm } = useFeedback();
  const [entries, setEntries] = useState(initial);
  const [pool, setPool] = useState(initialPool);
  const [q, setQ] = useState("");
  const [pos, setPos] = useState("");
  const [adding, setAdding] = useState<number | null>(null);
  const [form, setForm] = useState<{ mode: "new"; name: string } | { mode: "edit"; entry: Entry } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const setErr = (text: string) => text && notify(text, "error");

  const inRound = useMemo(() => new Set(entries.map((e) => e.id)), [entries]);
  // ยังไม่พิมพ์ = ทุกคนที่ยังไม่อยู่ในรอบ · พิมพ์แล้ว = ทุกคนที่ชื่อตรง (คนที่อยู่ในรอบแล้วแสดงเครื่องหมายถูก)
  const found = useMemo(() => {
    const k = norm(q);
    return pool.filter((p) => (!pos || p.pos === pos) && (k ? matches(p, k) : !inRound.has(p.id)));
  }, [pool, q, pos, inRound]);
  const results = found.slice(0, SHOW);

  const add = async (p: PlayerRow) => {
    setAdding(p.id);
    const res = await addToNtCallup(callup.id, p.id);
    setAdding(null);
    if (!res.ok) return setErr(res.error);
    setEntries((xs) => (xs.some((x) => x.id === p.id) ? xs : [...xs, { ...p, no: null, captain: null, entryClub: p.club }]));
    notify(`เพิ่ม ${p.name} แล้ว`);
    if (q) {
      setQ("");
      searchRef.current?.focus();
    }
  };

  const remove = async (e: Entry) => {
    if (!(await confirm({ title: `เอา ${e.name} ออกจากรอบนี้?`, body: "ข้อมูลนักฟุตบอลยังอยู่ เพิ่มกลับเข้ามาได้", action: "เอาออก", danger: true }))) return;
    // เอาออกจากรายการทันที (ไม่ต้องรอเซิร์ฟเวอร์) — ไม่สำเร็จค่อยใส่กลับที่เดิมพร้อมข้อความ
    const at = entries.findIndex((x) => x.id === e.id);
    setEntries((xs) => xs.filter((x) => x.id !== e.id));
    const res = await removeFromNtCallup(callup.id, e.id);
    if (!res.ok) {
      setEntries((xs) => (xs.some((x) => x.id === e.id) ? xs : [...xs.slice(0, at), e, ...xs.slice(at)]));
      setErr(res.error);
    }
  };

  const patchEntry = async (e: Entry, patch: { no?: string | null; captain?: string | null }) => {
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

  const newPlayer = () => setForm({ mode: "new", name: q.trim() });

  return (
    <div>
      <RoundInfo callup={callup} count={entries.length} />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* ===== เลือกนักฟุตบอล ===== */}
        <section className={`overflow-hidden lg:sticky lg:top-6 lg:order-2 lg:flex lg:max-h-[calc(100vh-3rem)] lg:flex-col ${cardCls}`}>
          <div className="flex-none p-5 pb-3">
            <h2 className="normal-case text-[17px] font-semibold">เลือกนักฟุตบอลเข้ารอบ</h2>
            <label className="relative mt-3 block">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-adm-faint" />
              <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อ หรือสโมสร" aria-label="ค้นหานักฟุตบอลเพื่อเพิ่ม" autoComplete="off" className={`${inputCls} pl-11`} />
            </label>
            <div className="mt-2 flex flex-wrap gap-0.5" role="group" aria-label="ตำแหน่ง">
              {[{ value: "", label: "ทั้งหมด" }, ...POS_LIST.map((x) => ({ value: x.value as string, label: x.value === "GK" ? "ประตู" : x.label }))].map((x) => (
                <button key={x.value} type="button" onClick={() => setPos(x.value)} aria-pressed={pos === x.value} className={`h-9 rounded-lg px-2 text-sm transition-colors ${pos === x.value ? "bg-adm-tint font-medium text-adm-blue" : "text-adm-soft hover:bg-adm-bg hover:text-adm-ink"}`}>
                  {x.label}
                </button>
              ))}
            </div>
          </div>
          <ul className="max-h-80 overflow-y-auto lg:max-h-none lg:min-h-0 lg:flex-1">
            {results.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-2">
                <Face src={p.photo} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]">{p.name}</span>
                  <span className="block truncate text-[13px] text-adm-soft">{[POS_LIST.find((x) => x.value === p.pos)?.label, p.club].filter(Boolean).join(" · ") || "ไม่ระบุตำแหน่ง"}</span>
                </span>
                {inRound.has(p.id) ? (
                  <span className="flex flex-none items-center gap-1 text-sm font-medium text-emerald-700">
                    <Check className="h-4 w-4" />
                    อยู่ในรอบ
                  </span>
                ) : (
                  <button type="button" onClick={() => add(p)} disabled={adding !== null} aria-label={`เพิ่ม ${p.name} เข้ารอบ`} className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-adm-tint text-adm-blue transition-colors hover:bg-adm-blue hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-adm-blue disabled:opacity-50">
                    {adding === p.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                  </button>
                )}
              </li>
            ))}
            {found.length === 0 && <li className="px-5 py-6 text-center text-[15px] text-adm-soft">{q.trim() ? `ไม่พบ “${q.trim()}”` : "ไม่มีคนให้เลือกเพิ่มแล้ว"}</li>}
            {found.length > SHOW && <li className="px-5 py-3 text-center text-sm text-adm-soft">มีอีก {found.length - SHOW} คน พิมพ์ชื่อเพื่อค้นหา</li>}
          </ul>
          <div className="flex-none border-t border-adm-line p-3">
            <button type="button" onClick={newPlayer} className={`${btn.ghost} w-full !text-adm-blue`}>
              <UserPlus className="h-5 w-5 flex-none" />
              <span className="truncate">{q.trim() && found.length === 0 ? `เพิ่ม “${q.trim()}” เป็นคนใหม่` : "ไม่มีชื่อ? เพิ่มคนใหม่"}</span>
            </button>
          </div>
        </section>

        {/* ===== รายชื่อในรอบ ===== */}
        <section className={`overflow-hidden lg:order-1 ${cardCls}`}>
          <div className="px-5 pb-1 pt-5 sm:px-6">
            <h2 className="normal-case text-[17px] font-semibold">รายชื่อในรอบนี้ {entries.length} คน</h2>
            <p className="mt-0.5 text-sm text-adm-soft">เพิ่มหรือแก้แล้วบันทึกให้ทันที</p>
          </div>
          {entries.length === 0 ? (
            <p className="px-6 py-14 text-center text-[15px] text-adm-soft">ยังไม่มีรายชื่อ กดปุ่ม + หลังชื่อนักฟุตบอลเพื่อเพิ่ม</p>
          ) : (
            <div className="pb-3">
              {groups.map((g) => (
                <div key={g.key}>
                  <h3 className="px-5 pb-1 pt-5 text-sm font-medium text-adm-blue sm:px-6">
                    {g.label} {g.list.length} คน
                  </h3>
                  <ol>
                    {g.list.map((e) => (
                      <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2 transition-colors hover:bg-adm-bg sm:px-6">
                        <Face src={e.photo} />
                        <span className="min-w-0 flex-1 basis-40">
                          <span className="block truncate text-base font-medium">{e.name}</span>
                          <span className="block truncate text-sm text-adm-soft">{e.entryClub ?? e.club ?? "ไม่ระบุสโมสร"}</span>
                        </span>
                        <span className="flex flex-none items-center gap-1 max-sm:pl-14">
                          <NoInput name={e.name} value={e.no} onSave={(no) => patchEntry(e, { no })} />
                          <select
                            value={e.captain ?? ""}
                            onChange={(ev) => patchEntry(e, { captain: ev.target.value || null })}
                            aria-label={`กัปตัน: ${e.name}`}
                            className={`h-10 rounded-lg border border-transparent px-2 text-sm transition-colors focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15 ${e.captain ? "bg-amber-100 font-medium text-amber-900" : "bg-transparent text-adm-soft hover:border-[#d3dae4]"}`}
                          >
                            <option value="">ผู้เล่น</option>
                            <option value="captain">กัปตัน</option>
                            <option value="vice">รองกัปตัน</option>
                          </select>
                          <button type="button" onClick={() => setForm({ mode: "edit", entry: e })} aria-label={`แก้ข้อมูล ${e.name}`} title="แก้ข้อมูลนักฟุตบอล" className={btn.icon}>
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => remove(e)} aria-label={`เอา ${e.name} ออกจากรอบ`} title="เอาออกจากรอบ" className={btn.iconDanger}>
                            <X className="h-5 w-5" />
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
      </div>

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
                notify(`เพิ่ม ${res.player.name} แล้ว`);
              }
              return res;
            }
            const res = await saveNtPlayer(input);
            if (res.ok) {
              setPool((xs) => xs.map((x) => (x.id === res.player.id ? res.player : x)));
              setEntries((xs) => xs.map((x) => (x.id === res.player.id ? { ...x, ...res.player } : x)));
              setForm(null);
              notify("บันทึกแล้ว");
            }
            return res;
          }}
        />
      )}
    </div>
  );
}

// ช่องเบอร์เสื้อ: บันทึกเมื่อออกจากช่อง (หรือกด Enter)
function NoInput({ name, value, onSave }: { name: string; value: string | null; onSave: (no: string | null) => void }) {
  const [v, setV] = useState(value ?? "");
  const commit = () => {
    const next = v.trim() || null;
    if (next !== (value ?? null)) onSave(next);
  };
  return (
    <input
      value={v}
      onChange={(e) => setV(e.target.value.replace(/[^\d]/g, "").slice(0, 3))}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      inputMode="numeric"
      placeholder="เบอร์"
      aria-label={`เบอร์เสื้อ: ${name}`}
      className="h-10 w-16 rounded-lg border border-[#d3dae4] bg-white px-1 text-center text-base font-medium tabular-nums placeholder:text-sm placeholder:font-normal placeholder:text-[#8f9aab] focus:border-adm-blue focus:outline-none focus:ring-3 focus:ring-adm-blue/15"
    />
  );
}

// ข้อมูลรอบ (ชื่อรายการ วันที่ สถานที่) — กด "แก้ไข" เพื่อแก้ · ลบรอบได้จากที่นี่
function RoundInfo({ callup, count }: { callup: CallupInfo; count: number }) {
  const router = useRouter();
  const { notify, confirm } = useFeedback();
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
      notify("บันทึกแล้ว");
      router.refresh();
    });
  };
  const remove = async () => {
    if (!(await confirm({ title: `ลบรอบ “${callup.title}”?`, body: `รายชื่อ ${count} คนในรอบนี้จะหายจากประวัติการเรียกตัว ข้อมูลนักฟุตบอลยังอยู่`, action: "ลบรอบ", danger: true }))) return;
    start(async () => {
      const res = await deleteNtCallup(callup.id);
      if (!res.ok) return notify(res.error, "error");
      notify("ลบรอบเรียกตัวแล้ว");
      router.push(`/fa-admin/teams/${callup.team}`);
    });
  };

  if (!editing)
    return (
      <div className="-mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-adm-soft">
        <span className="flex items-center gap-2">
          <CalendarDays className="h-4.5 w-4.5" strokeWidth={1.8} />
          {callup.period}
        </span>
        {callup.venue && (
          <span className="flex items-center gap-2">
            <MapPin className="h-4.5 w-4.5" strokeWidth={1.8} />
            {callup.venue}
          </span>
        )}
        {callup.isLatest && <Chip tone="good">ชุดปัจจุบันบนเว็บ</Chip>}
        <span className="flex gap-1 sm:ml-auto">
          <button type="button" onClick={() => setEditing(true)} className={btn.small}>
            <Pencil className="h-4 w-4" />
            แก้ชื่อหรือวันที่
          </button>
          <button type="button" onClick={remove} disabled={pending} className={btn.smallDanger}>
            <Trash2 className="h-4 w-4" />
            ลบรอบ
          </button>
        </span>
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
  const label = `flex flex-col gap-1.5 ${labelCls}`;
  return (
    <form onSubmit={onSubmit} className={`space-y-5 p-6 ${cardCls}`}>
      <label className={label}>
        <span>
          ชื่อรอบ <span className="text-red-500">*</span>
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
