"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { makeCoachInstructor, searchInstructorCandidates, type InstructorCandidate } from "@/app/(admin)/instructors/actions";
import { Chip, btn, inputCls } from "@/components/admin/ui";

// ดึงผู้ฝึกสอนในระบบมาเป็นวิทยากร (instructorId = ผูกกับวิทยากรที่มีอยู่แล้ว)
export function CoachInstructorPicker({ instructorId = null }: { instructorId?: number | null }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<InstructorCandidate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef("");
  const router = useRouter();

  const onChange = (value: string) => {
    setQ(value);
    latest.current = value;
    if (timer.current) clearTimeout(timer.current);
    if (value.trim().length < 2) return setRows(null);
    timer.current = setTimeout(async () => {
      const found = await searchInstructorCandidates(value);
      if (latest.current === value) setRows(found);
    }, 300);
  };

  const pick = (id: number) =>
    start(async () => {
      setError(null);
      const res = await makeCoachInstructor(id, instructorId);
      if (!res.ok) setError(res.error);
      else if (instructorId) router.refresh();
      else router.push(`/instructors/${res.id}`);
    });

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-adm-faint" />
        <input aria-label="ค้นหาผู้ฝึกสอน" value={q} onChange={(e) => onChange(e.target.value)} placeholder="ชื่อ นามสกุล เลขบัตร หรือ AFC ID" className={`${inputCls} pl-10`} />
      </div>
      {error && (
        <p role="alert" className="text-[15px] font-medium text-red-700">
          {error}
        </p>
      )}
      {rows?.length === 0 && <p className="text-[15px] text-adm-soft">ไม่พบผู้ฝึกสอนชื่อนี้</p>}
      {rows && rows.length > 0 && (
        <ul className="divide-y divide-adm-line">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium text-adm-ink">{r.name}</p>
                <p className="text-sm text-adm-soft">
                  {r.level ? `ระดับ ${r.level}` : "ยังไม่มีใบอนุญาต"}
                  {!r.hasAccount && " · ยังไม่มีบัญชีเข้าสู่ระบบ"}
                </p>
              </div>
              {r.isInstructor ? (
                <Chip>เป็นวิทยากรแล้ว</Chip>
              ) : (
                <button type="button" disabled={pending} onClick={() => pick(r.id)} className={btn.smallPrimary}>
                  {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {instructorId ? "เลือกคนนี้" : "ตั้งเป็นวิทยากร"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
