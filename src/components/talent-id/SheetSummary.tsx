import { Check, ExternalLink, Minus, Star, X } from "lucide-react";
import { GRADE_TONE } from "@/lib/talent-id/constants";
import { MARKS, PERFORMANCE, POTENTIAL, SIDES, menLabels, styleLabels, type Mark, type Sheet } from "@/lib/talent-id/scout-sheet";
import { tf } from "./TidUi";

// สัญลักษณ์ตามตาราง FIFA: ดาว = เด่น · ติ๊ก = ดี · ขีด = เฉยๆ · กากบาท = ไม่ได้
export const MARK_ICON = { S: Star, G: Check, N: Minus, X } as const;
const MARK_INK: Record<Mark, string> = { S: "text-tid-gold-ink", G: "text-tid-green", N: "text-tid-text-3", X: "text-tid-red" };

export function MarkSign({ mark }: { mark: Mark | null }) {
  if (!mark) return <span className="text-tid-faint">–</span>;
  const Icon = MARK_ICON[mark];
  return <Icon role="img" aria-label={MARKS[mark]} className={`h-[18px] w-[18px] ${MARK_INK[mark]} ${mark === "S" ? "fill-current" : ""}`} strokeWidth={3} />;
}

// ใบประเมิน 1 ใบของสเกาต์ 1 คน แบบอ่านอย่างเดียว (ข้อมูลลับ — ใช้เฉพาะหน้าของเจ้าหน้าที่) · ช่องที่ไม่ได้กรอกไม่แสดง
export function SheetSummary({ sheet: s, by }: { sheet: Sheet; by: string }) {
  const texts = [
    ["Talent", s.talent],
    ["MEN", menLabels(s).join(" · ")],
    ["Look Like", [...styleLabels(s), s.look].filter(Boolean).join(" · ")],
    ["Comment", s.note],
  ].filter(([, v]) => v);
  return (
    <div className="text-sm">
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <b>{by}</b>
        {s.grade && (
          <span className="inline-flex items-center gap-1.5">
            <span className={`${tf} grid h-6 w-6 place-items-center rounded text-sm font-bold ${GRADE_TONE[s.grade]}`}>{s.grade}</span>
            <span className="text-tid-muted">{POTENTIAL[s.grade].short}</span>
          </span>
        )}
        {s.perf && (
          <span>
            ฟอร์ม <b className={tf}>{s.perf}</b> <span className="text-tid-muted">{PERFORMANCE[s.perf]}</span>
          </span>
        )}
        {SIDES.map(
          (k) =>
            s[k.key] && (
              <span key={k.key} className="inline-flex items-center gap-1">
                <span className="text-xs text-tid-muted">{k.code}</span> <MarkSign mark={s[k.key]} />
              </span>
            ),
        )}
        {s.watch && <span className="font-semibold text-tid-gold-ink">★ น่าจับตามอง</span>}
        {s.video && (
          <a href={s.video} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center gap-1 underline decoration-tid-underline underline-offset-4 hover:text-tid-gold-ink">
            <ExternalLink aria-hidden className="h-3.5 w-3.5" /> ดูคลิป
          </a>
        )}
      </p>
      {texts.length > 0 && (
        <dl className="mt-1.5 space-y-1 leading-relaxed text-tid-text-2">
          {texts.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-2">
              <dt className="text-tid-muted">{k}</dt>
              <dd className="whitespace-pre-line break-words">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
