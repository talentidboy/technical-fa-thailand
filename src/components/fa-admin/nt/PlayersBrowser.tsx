"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, UserRound } from "lucide-react";
import { Thumb } from "@/components/ui/Thumb";
import { useFeedback } from "../Feedback";
import { EmptyBox, PageHeader, btn, inputCls } from "../ui";
import { POS_LIST, ageOf, posLabel } from "@/lib/fa-cms/nt";
import { deleteNtPlayer, saveNtPlayer, type PlayerRow } from "@/app/fa-admin/nt-actions";
import { PlayerForm } from "./PlayerForm";

export type BrowserPlayer = PlayerRow & { rounds: number; last: string | null };

// คำค้นแบบไม่สนตัวพิมพ์/ช่องว่าง — ค้นได้ทั้งชื่อไทย ชื่ออังกฤษ และสโมสร
export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");
export const matches = (p: { name: string; nameEn: string | null; club?: string | null }, q: string) => !q || norm(p.name).includes(q) || norm(p.nameEn ?? "").includes(q) || norm(p.club ?? "").includes(q);

const PAGE = 60;

// ฐานข้อมูลนักฟุตบอล: ค้นหา · กรองชาย/หญิง/ตำแหน่ง · กดการ์ดเพื่อแก้ · ปุ่มเพิ่มคนใหม่
export function PlayersBrowser({ players, startNew }: { players: BrowserPlayer[]; startNew: boolean }) {
  const router = useRouter();
  const { notify } = useFeedback();
  const [list, setList] = useState(players);
  const [q, setQ] = useState("");
  const [gender, setGender] = useState<"all" | "M" | "F">("all");
  const [pos, setPos] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [edit, setEdit] = useState<BrowserPlayer | "new" | null>(startNew ? "new" : null);

  const shown = useMemo(() => {
    const k = norm(q);
    return list.filter((p) => (gender === "all" || p.gender === gender) && (!pos || (pos === "none" ? !p.pos : p.pos === pos)) && matches(p, k));
  }, [list, q, gender, pos]);

  const close = () => setEdit(null);

  return (
    <>
      <PageHeader
        title="นักฟุตบอล"
        description="แก้ที่นี่ครั้งเดียว ทุกทีมที่คนนั้นติดเปลี่ยนตาม"
        actions={
          <button type="button" onClick={() => setEdit("new")} className={btn.primary}>
            <Plus className="h-5 w-5" />
            เพิ่มนักฟุตบอล
          </button>
        }
      />
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-adm-faint" />
          <input value={q} onChange={(e) => (setQ(e.target.value), setLimit(PAGE))} placeholder="ค้นหาชื่อ หรือสโมสร" aria-label="ค้นหานักฟุตบอล" className={`${inputCls} pl-11`} />
        </label>
        <Segment
          label="ประเภท"
          value={gender}
          onChange={(k) => (setGender(k as typeof gender), setLimit(PAGE))}
          options={[
            ["all", "ทั้งหมด"],
            ["M", "ชาย"],
            ["F", "หญิง"],
          ]}
        />
        <Segment label="ตำแหน่ง" value={pos} onChange={(k) => (setPos(k), setLimit(PAGE))} options={[["", "ทุกตำแหน่ง"], ...POS_LIST.map((p) => [p.value, p.value === "GK" ? "ประตู" : p.label] as [string, string]), ["none", "ไม่ระบุ"]]} />
      </div>

      <p className="mt-5 text-[15px] text-adm-soft">{shown.length === list.length ? `${list.length} คน` : `พบ ${shown.length} จาก ${list.length} คน`}</p>

      {shown.length === 0 ? (
        <div className="mt-3">
          <EmptyBox
            title={`ไม่พบนักฟุตบอล${q ? ` “${q}”` : ""}`}
            action={
              <button type="button" onClick={() => setEdit("new")} className={btn.secondary}>
                <Plus className="h-5 w-5" />
                เพิ่มเป็นคนใหม่
              </button>
            }
          />
        </div>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.slice(0, limit).map((p) => {
            const age = ageOf(p.dob);
            return (
              <li key={p.id}>
                <button type="button" onClick={() => setEdit(p)} className="flex h-full w-full items-stretch overflow-hidden rounded-2xl bg-white text-left shadow-adm transition-colors hover:bg-adm-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-adm-blue">
                  <span className="flex min-h-28 w-24 flex-none items-center justify-center overflow-hidden bg-[#e6eaf0]">
                    {p.photo ? <Thumb src={p.photo} alt="" width={96} height={120} loading="lazy" className="h-28 w-full object-cover object-top" /> : <UserRound className="h-9 w-9 text-[#9aa6b8]" strokeWidth={1.5} />}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-3">
                    <span className="truncate text-base font-semibold">{p.name}</span>
                    <span className="mt-0.5 truncate text-sm text-adm-soft">{[posLabel(p.pos), age != null ? `${age} ปี` : null].filter(Boolean).join(" · ")}</span>
                    <span className="truncate text-sm text-adm-soft">{p.club ?? "ไม่ระบุสโมสร"}</span>
                    <span className="mt-1.5 truncate text-[13px] text-adm-faint">{p.rounds ? `เรียกตัว ${p.rounds} รอบ${p.last ? ` ล่าสุด ${p.last}` : ""}` : "ยังไม่เคยถูกเรียกตัว"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {shown.length > limit && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setLimit((n) => n + PAGE)} className={btn.secondary}>
            แสดงเพิ่มอีก {Math.min(PAGE, shown.length - limit)} คน
          </button>
        </div>
      )}

      {edit && (
        <PlayerForm
          title={edit === "new" ? "เพิ่มนักฟุตบอล" : edit.name}
          initial={edit === "new" ? { gender: gender === "F" ? "F" : "M", name: q.trim() } : edit}
          showGender
          onClose={close}
          onSubmit={async (input) => {
            const res = await saveNtPlayer(input);
            if (res.ok) {
              const row = { ...res.player, rounds: edit === "new" ? 0 : edit.rounds, last: edit === "new" ? null : edit.last };
              setList((xs) => (edit === "new" ? [row, ...xs] : xs.map((x) => (x.id === row.id ? row : x))));
              close();
              notify(edit === "new" ? `เพิ่ม ${row.name} แล้ว` : "บันทึกแล้ว");
              router.refresh();
            }
            return res;
          }}
          onDelete={
            edit === "new"
              ? undefined
              : async () => {
                  const res = await deleteNtPlayer(edit.id);
                  if (res.ok) {
                    setList((xs) => xs.filter((x) => x.id !== edit.id));
                    close();
                    notify("ลบนักฟุตบอลแล้ว");
                    router.refresh();
                  }
                  return res;
                }
          }
        />
      )}
    </>
  );
}

// ปุ่มกรองเรียงในรางเดียว (หน้าตาเดียวกับแท็บ)
function Segment({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#e6eaf0] p-1 scrollbar-none">
      {options.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k} className={`h-9 flex-none rounded-lg px-3 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-adm-blue ${value === k ? "bg-white font-medium text-adm-ink shadow-adm" : "text-adm-soft hover:text-adm-ink"}`}>
          {l}
        </button>
      ))}
    </div>
  );
}
