import Link from "next/link";
import { reviewResitRequest, updateResitEntry } from "@/app/(admin)/course-sessions/resits/actions";
import { coachName } from "@/lib/coach/name";
import { confirmPath } from "@/lib/course/confirm";
import type { ResitEntryRow } from "@/lib/course/resits";
import { CONFIRM_STATUS, resitLabel } from "@/lib/course/workflow";
import { Chip, btn, inputCls } from "@/components/admin/ui";
import { ResultForm } from "@/components/ui/ResultForm";
import { CopyLinkButton } from "./CopyLinkButton";

// ใครสอบอะไร มาจากรุ่นไหน
function Person({ e, target }: { e: ResitEntryRow; target?: string }) {
  const from = e.application.courseSession;
  return (
    <div className="min-w-52 flex-1">
      <Link href={`/coaches/${e.application.coachId}`} className="text-[15px] font-medium text-adm-ink hover:underline">
        {coachName(e.application.coach)}
      </Link>
      <p className="text-sm text-adm-soft">
        {resitLabel(e.part)} · จาก {from.name}
      </p>
      {target && <p className="mt-0.5 text-sm font-medium text-adm-ink">ขอไปสอบกับ {target}</p>}
    </div>
  );
}

// คำขอสอบซ่อมร่วมรุ่นที่รอแอดมินอนุมัติ
export function ResitRequests({ entries, targetOf }: { entries: ResitEntryRow[]; targetOf?: (e: ResitEntryRow) => string }) {
  return (
    <ul className="divide-y divide-adm-line">
      {entries.map((e) => (
        <li key={e.id} className="px-6 py-4">
          <ResultForm action={reviewResitRequest} quiet className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <input type="hidden" name="entryId" value={e.id} />
            <Person e={e} target={targetOf?.(e)} />
            <input name="message" maxLength={1000} aria-label={`ข้อความถึง ${coachName(e.application.coach)}`} placeholder="วันเวลาที่ต้องมาสอบ หรือเหตุผลที่ไม่อนุมัติ" className={`${inputCls} sm:w-80`} />
            <div className="flex gap-2">
              <button name="op" value="approve" className={btn.smallPrimary}>
                อนุมัติ
              </button>
              <button name="op" value="reject" className={btn.smallDanger}>
                ไม่อนุมัติ
              </button>
            </div>
          </ResultForm>
        </li>
      ))}
    </ul>
  );
}

// คนที่อนุมัติแล้ว: ยืนยันมาได้หรือยัง
export function ResitGuests({ entries, asking }: { entries: ResitEntryRow[]; asking: boolean }) {
  return (
    <ul className="divide-y divide-adm-line">
      {entries.map((e) => {
        const c = CONFIRM_STATUS[e.confirmStatus];
        const hasEmail = Boolean(e.application.coach.email || e.application.coach.systemUser?.email);
        return (
          <li key={e.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-6 py-4">
            <Person e={e} />
            {c && <Chip tone={c.tone}>{c.label}</Chip>}
            <ResultForm action={updateResitEntry} quiet className="flex flex-wrap gap-2">
              <input type="hidden" name="entryId" value={e.id} />
              {e.confirmStatus !== "CONFIRMED" && (
                <>
                  {asking && (
                    <>
                      <button name="op" value="resend" className={btn.small}>
                        ส่งอีเมลอีกครั้ง
                      </button>
                      <CopyLinkButton path={confirmPath(e.confirmToken)} label="คัดลอกลิงก์ยืนยัน" className={btn.small} />
                    </>
                  )}
                  <button name="op" value="confirm" className={btn.small}>
                    ยืนยันแทน
                  </button>
                </>
              )}
              <button name="op" value="decline" className={btn.smallDanger}>
                มาไม่ได้
              </button>
            </ResultForm>
            {e.message && <p className="w-full text-sm text-adm-soft">ข้อความถึงผู้สอบ: {e.message}</p>}
            {!hasEmail && e.confirmStatus !== "CONFIRMED" && <p className="w-full text-sm text-amber-700">ไม่มีอีเมล — คัดลอกลิงก์ส่งให้ทาง LINE</p>}
          </li>
        );
      })}
    </ul>
  );
}
