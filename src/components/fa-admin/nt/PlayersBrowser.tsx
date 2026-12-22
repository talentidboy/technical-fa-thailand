"use client";
/* eslint-disable @next/next/no-img-element -- รูปตัวอย่างในหลังบ้าน */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, UserRound } from "lucide-react";
import { btn, inputCls } from "@/components/admin/ui";
import { POS_LIST, ageOf, posLabel } from "@/lib/fa-cms/nt";
import { deleteNtPlayer, saveNtPlayer, type PlayerRow } from "@/app/fa-admin/nt-actions";
import { PlayerForm } from "./PlayerForm";

export type BrowserPlayer = PlayerRow & { rounds: number; last: string | null };

// คำค้นแบบไม่สนตัวพิมพ์/ช่องว่าง — ค้นได้ทั้งชื่อไทย ชื่ออังกฤษ และสโมสร
export const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");
export const matches = (p: { name: string; nameEn: string | null; club?: string | null }, q: string) => !q || norm(p.name).includes(q) || norm(p.nameEn ?? "").includes(q) || norm(p.club ?? "").includes(q);

const PAGE = 60;

// ฐานข้อมูลนักฟุตบอล: ค้นหา · กรองชาย/หญิง/ตำแหน่ง · กดแถวเพื่อแก้ · ปุ่มเพิ่มคนใหม่
export function PlayersBrowser({ players, startNew }: { players: BrowserPlayer[]; startNew: boolean }) {
  const router = useRouter();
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
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-60">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => (setQ(e.target.value), setLimit(PAGE))} placeholder="ค้นหาชื่อ หรือสโมสร" aria-label="ค้นหานักฟุตบอล" className={`${inputCls} pl-9`} />
        </label>
        <div className="flex rounded-lg border border-slate-300 bg-white p-0.5" role="group" aria-label="ประเภท">
          {(
            [
              ["all", "ทั้งหมด"],
              ["M", "ชาย"],
              ["F", "หญิง"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} type="button" onClick={() => (setGender(k), setLimit(PAGE))} aria-pressed={gender === k} className={`h-8 rounded-md px-3 text-sm font-medium ${gender === k ? "bg-[#04223a] text-white" : "text-slate-600 hover:text-slate-900"}`}>
              {l}
            </button>
          ))}
        </div>
        <select value={pos} onChange={(e) => (setPos(e.target.value), setLimit(PAGE))} aria-label="ตำแหน่ง" className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-[#04223a] focus:outline-none">
          <option value="">ทุกตำแหน่ง</option>
          {POS_LIST.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
          <option value="none">ไม่ระบุตำแหน่ง</option>
        </select>
        <button type="button" onClick={() => setEdit("new")} className={`${btn.primary} sm:ml-auto`}>
          <Plus className="h-4 w-4" />
          เพิ่มนักฟุตบอลใหม่
        </button>
      </div>

      <p className="mt-4 text-sm text-slate-500">
        {shown.length === list.length ? `ทั้งหมด ${list.length} คน` : `พบ ${shown.length} จาก ${list.length} คน`}
      </p>

      {shown.length === 0 ? (
        <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <p className="text-sm text-slate-600">ไม่พบนักฟุตบอล{q ? ` “${q}”` : ""}</p>
          <button type="button" onClick={() => setEdit("new")} className={`${btn.primary} mt-4`}>
            <Plus className="h-4 w-4" />
            เพิ่มนักฟุตบอลใหม่
          </button>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {shown.slice(0, limit).map((p) => {
            const age = ageOf(p.dob);
            return (
              <li key={p.id}>
                <button type="button" onClick={() => setEdit(p)} className="flex w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-slate-50 sm:px-5">
                  <span className="flex h-12 w-12 flex-none items-center justify-center overflow-hidden rounded-full bg-slate-100">{p.photo ? <img src={p.photo} alt="" width={48} height={48} decoding="async" className="h-full w-full object-cover object-top" loading="lazy" /> : <UserRound className="h-5 w-5 text-slate-300" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {p.name}
                      {p.nameEn && <span className="ml-2 font-normal text-slate-400">{p.nameEn}</span>}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">{[posLabel(p.pos), p.club, age != null ? `${age} ปี` : null, p.gender === "F" ? "หญิง" : null].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className="hidden flex-none text-right text-xs text-slate-500 sm:block">
                    {p.rounds ? (
                      <>
                        <span className="block font-medium text-slate-700">ติดทีมชาติ {p.rounds} รอบ</span>
                        {p.last && <span className="block">ล่าสุด {p.last}</span>}
                      </>
                    ) : (
                      "ยังไม่เคยถูกเรียกตัว"
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {shown.length > limit && (
        <div className="mt-4 text-center">
          <button type="button" onClick={() => setLimit((n) => n + PAGE)} className={btn.secondary}>
            แสดงเพิ่ม (อีก {shown.length - limit} คน)
          </button>
        </div>
      )}

      {edit && (
        <PlayerForm
          title={edit === "new" ? "เพิ่มนักฟุตบอลใหม่" : `แก้ข้อมูล ${edit.name}`}
          initial={edit === "new" ? { gender: gender === "F" ? "F" : "M", name: q.trim() } : edit}
          showGender
          onClose={close}
          onSubmit={async (input) => {
            const res = await saveNtPlayer(input);
            if (res.ok) {
              const row = { ...res.player, rounds: edit === "new" ? 0 : edit.rounds, last: edit === "new" ? null : edit.last };
              setList((xs) => (edit === "new" ? [row, ...xs] : xs.map((x) => (x.id === row.id ? row : x))));
              close();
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
