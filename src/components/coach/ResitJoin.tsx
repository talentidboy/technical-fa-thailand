import { cancelResitRequest, requestResit } from "@/app/me/courses/actions";
import { sessionDates, type ResitHost } from "@/lib/course/resits";
import { resitLabel } from "@/lib/course/workflow";
import { ResultForm } from "@/components/ui/ResultForm";
import { btn } from "@/components/admin/ui";

type Session = { name: string; venue: string | null; startDate: Date | null; endDate: Date | null };
export type ResitView = {
  id: number;
  resitPart: string | null;
  open: { id: number; approval: string; message: string | null; courseSession: Session } | null;
  rejected: { message: string | null; courseSession: Session } | null; // คำขอล่าสุดที่ไม่ได้รับอนุมัติ
};

const where = (s: Session) => [sessionDates(s) ?? "รอกำหนดวัน", s.venue].filter(Boolean).join(" · ");

// ผู้ที่ติดโปร/เฟรม: เลือกรุ่นถัดไปที่จะไปสอบซ่อมร่วม → รอเจ้าหน้าที่อนุมัติ → เห็นวันและสถานที่
export function ResitJoin({ app, hosts }: { app: ResitView; hosts: ResitHost[] }) {
  const { open, rejected } = app;
  return (
    <div className="rounded-xl bg-amber-50 px-4 py-4 text-[15px] text-amber-950 sm:px-5">
      <p className="font-semibold">{resitLabel(app.resitPart)}</p>
      {open?.approval === "REQUESTED" ? (
        <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            ขอสอบซ่อมร่วมกับ {open.courseSession.name} แล้ว รอเจ้าหน้าที่อนุมัติ
            <br />
            {where(open.courseSession)}
          </p>
          <ResultForm action={cancelResitRequest} quiet className="flex-none">
            <input type="hidden" name="entryId" value={open.id} />
            <button className={btn.small}>ยกเลิกคำขอ</button>
          </ResultForm>
        </div>
      ) : open ? (
        <p className="mt-1">
          สอบซ่อมร่วมกับ {open.courseSession.name}
          <br />
          {where(open.courseSession)}
          {open.message && (
            <>
              <br />
              จากเจ้าหน้าที่: {open.message}
            </>
          )}
        </p>
      ) : (
        <>
          {rejected && (
            <p className="mt-1">
              เจ้าหน้าที่ยังไม่อนุมัติ {rejected.courseSession.name}
              {rejected.message && `: ${rejected.message}`}
            </p>
          )}
          <p className="mt-1">
            {hosts.length > 0 ? "ไม่ต้องเรียนใหม่ เลือกรุ่นที่จะไปสอบซ่อมร่วม แล้วรอเจ้าหน้าที่อนุมัติ" : "ไม่ต้องเรียนใหม่ ไปสอบซ่อมร่วมกับรุ่นถัดไปได้ เมื่อเปิดรุ่นใหม่ระบบจะแจ้งให้ทราบ"}
          </p>
          {hosts.length > 0 && (
            <ul className="mt-3 space-y-2">
              {hosts.map((h) => (
                <li key={h.id} className="rounded-lg bg-white px-4 py-3 text-adm-ink">
                  <ResultForm action={requestResit} quiet className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <input type="hidden" name="applicationId" value={app.id} />
                    <input type="hidden" name="courseSessionId" value={h.id} />
                    <span className="min-w-0">
                      <span className="block font-semibold">{h.name}</span>
                      <span className="block text-adm-soft">{where(h)}</span>
                    </span>
                    <button className={btn.primary}>ขอสอบซ่อมกับรุ่นนี้</button>
                  </ResultForm>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
