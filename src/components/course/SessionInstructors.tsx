import Link from "next/link";
import { ResultForm } from "@/components/ui/ResultForm";
import { Chip, btn, inputCls, inputSmCls } from "@/components/admin/ui";
import { ASSIGNMENT_ROLE } from "@/lib/course/instructors";
import {
  assignInstructor,
  declineInstructor,
  setAssignmentRole,
  setInstructorsNeeded,
  unassignInstructor,
} from "@/app/(admin)/instructors/actions";
import { UserRound } from "lucide-react";

export type SessionInstructorLink = {
  instructorId: number;
  name: string;
  photoUrl: string | null;
  affiliation: string | null;
  maxLevel: string | null;
  status: string;
  role: string;
  interestNote: string | null;
  interestedAt: Date | null;
  taught: number;
};

const fmt = (d: Date) => d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" });

function Avatar({ src, name }: { src: string | null; name: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img width={40} height={40} loading="lazy" decoding="async" src={src} alt="" className="h-10 w-10 flex-none rounded-full object-cover" />
  ) : (
    <span aria-label={name} className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-slate-100 text-slate-400">
      <UserRound className="h-5 w-5" />
    </span>
  );
}

function Hidden({ sessionId, instructorId }: { sessionId: number; instructorId: number }) {
  return (
    <>
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="instructorId" value={instructorId} />
    </>
  );
}

// วิทยากรของรุ่นอบรม 1 รุ่น: ได้รับมอบหมาย · ลงชื่อสนใจรอจัดสรร · เพิ่มเอง — ใช้ทั้งในหน้ารุ่นอบรมและหน้าจัดสรรวิทยากร
export function SessionInstructors({
  sessionId,
  needed,
  links,
  pool,
  locked = false,
  compact = false,
}: {
  sessionId: number;
  needed: number | null;
  links: SessionInstructorLink[];
  // วิทยากรที่เลือกเพิ่มได้ (ใช้งานอยู่ และยังไม่อยู่ในรุ่นนี้)
  pool: { id: number; name: string; maxLevel: string | null }[];
  // รุ่นจบแล้ว — ดูได้อย่างเดียว
  locked?: boolean;
  compact?: boolean;
}) {
  const assigned = links.filter((l) => l.status === "ASSIGNED").sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name, "th") : a.role === "LEAD" ? -1 : 1));
  const interested = links.filter((l) => l.status === "INTERESTED");
  const declined = links.filter((l) => l.status === "NOT_SELECTED");

  return (
    <div className={compact ? "space-y-5" : "space-y-8"}>
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">
            ได้รับมอบหมาย <span className="font-normal text-slate-500">{assigned.length}{needed ? ` / ${needed} คน` : " คน"}</span>
          </h3>
          {!locked && (
            <ResultForm action={setInstructorsNeeded} quiet className="flex items-center gap-2 text-sm text-slate-500">
              <input type="hidden" name="sessionId" value={sessionId} />
              <label htmlFor={`need-${sessionId}`}>ต้องการ</label>
              <input id={`need-${sessionId}`} name="instructorsNeeded" type="number" min={1} max={30} defaultValue={needed ?? ""} placeholder="–" className={`${inputSmCls} w-16 text-center`} />
              <span>คน</span>
              <button className={btn.small}>บันทึก</button>
            </ResultForm>
          )}
        </div>
        {assigned.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-500">ยังไม่มีวิทยากรที่ได้รับมอบหมาย</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {assigned.map((l) => (
              <li key={l.instructorId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <Avatar src={l.photoUrl} name={l.name} />
                <div className="min-w-40 flex-1">
                  <Link href={`/instructors/${l.instructorId}`} className="text-sm font-semibold text-slate-900 hover:underline">
                    {l.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {[l.affiliation, l.maxLevel ? `สอนได้ถึง ${l.maxLevel}` : null, `สอนมาแล้ว ${l.taught} รุ่น`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {locked ? (
                  <Chip tone={l.role === "LEAD" ? "navy" : "neutral"}>{ASSIGNMENT_ROLE[l.role]}</Chip>
                ) : (
                  <div className="flex items-center gap-2">
                    <Chip tone={l.role === "LEAD" ? "navy" : "neutral"}>{ASSIGNMENT_ROLE[l.role]}</Chip>
                    <ResultForm action={setAssignmentRole} quiet>
                      <Hidden sessionId={sessionId} instructorId={l.instructorId} />
                      <input type="hidden" name="role" value={l.role === "LEAD" ? "ASSISTANT" : "LEAD"} />
                      <button className={btn.small}>เปลี่ยนเป็น{ASSIGNMENT_ROLE[l.role === "LEAD" ? "ASSISTANT" : "LEAD"]}</button>
                    </ResultForm>
                    <ResultForm action={unassignInstructor} quiet>
                      <Hidden sessionId={sessionId} instructorId={l.instructorId} />
                      <button className={btn.smallDanger}>ถอนออก</button>
                    </ResultForm>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {!locked && (
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            ลงชื่อสนใจ รอจัดสรร <span className="font-normal text-slate-500">{interested.length} คน</span>
          </h3>
          {interested.length === 0 ? (
            <p className="text-sm text-slate-500">ยังไม่มีวิทยากรลงชื่อสนใจรุ่นนี้ — วิทยากรลงชื่อได้จากพอร์ทัลวิทยากร</p>
          ) : (
            <ul className="divide-y divide-amber-100 rounded-lg border border-amber-200 bg-amber-50/40">
              {interested.map((l) => (
                <li key={l.instructorId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <Avatar src={l.photoUrl} name={l.name} />
                  <div className="min-w-40 flex-1">
                    <Link href={`/instructors/${l.instructorId}`} className="text-sm font-semibold text-slate-900 hover:underline">
                      {l.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {[l.interestedAt ? `ลงชื่อ ${fmt(l.interestedAt)}` : null, l.maxLevel ? `สอนได้ถึง ${l.maxLevel}` : null, `สอนมาแล้ว ${l.taught} รุ่น`].filter(Boolean).join(" · ")}
                    </p>
                    {l.interestNote && <p className="mt-1 text-sm text-slate-700">“{l.interestNote}”</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ResultForm action={assignInstructor} quiet className="flex items-center gap-2">
                      <Hidden sessionId={sessionId} instructorId={l.instructorId} />
                      <select name="role" defaultValue="ASSISTANT" aria-label="บทบาท" className={inputSmCls}>
                        <option value="ASSISTANT">วิทยากรร่วม</option>
                        <option value="LEAD">วิทยากรหลัก</option>
                      </select>
                      <button className={btn.smallGood}>มอบหมาย</button>
                    </ResultForm>
                    <ResultForm action={declineInstructor} quiet>
                      <Hidden sessionId={sessionId} instructorId={l.instructorId} />
                      <button className={btn.small}>ไม่เลือก</button>
                    </ResultForm>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!locked && (
        <ResultForm action={assignInstructor} quiet className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="sessionId" value={sessionId} />
          <label className="flex min-w-56 flex-1 flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-700">เพิ่มวิทยากรเอง (ไม่ต้องรอลงชื่อ)</span>
            <select name="instructorId" required defaultValue="" className={inputCls}>
              <option value="" disabled>
                {pool.length ? "เลือกวิทยากร..." : "ไม่มีวิทยากรให้เลือกเพิ่ม"}
              </option>
              {pool.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.maxLevel ? ` (${p.maxLevel})` : ""}
                </option>
              ))}
            </select>
          </label>
          <select name="role" defaultValue="ASSISTANT" aria-label="บทบาท" className={inputCls.replace("w-full", "w-auto")}>
            <option value="ASSISTANT">วิทยากรร่วม</option>
            <option value="LEAD">วิทยากรหลัก</option>
          </select>
          <button className={btn.secondary} disabled={pool.length === 0}>
            มอบหมาย
          </button>
        </ResultForm>
      )}

      {declined.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-500 hover:text-slate-800">ไม่ได้รับเลือกรุ่นนี้ ({declined.length})</summary>
          <ul className="mt-2 space-y-1.5">
            {declined.map((l) => (
              <li key={l.instructorId} className="flex items-center gap-3">
                <span className="flex-1 text-slate-600">{l.name}</span>
                {!locked && (
                  <ResultForm action={unassignInstructor} quiet>
                    <Hidden sessionId={sessionId} instructorId={l.instructorId} />
                    <button className={btn.small}>ย้ายกลับไปรอจัดสรร</button>
                  </ResultForm>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
