import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fullName, posLabel, thDate } from "@/lib/talent-id/constants";
import { PrintButton } from "./ClientBits";
import { DeleteTestButton } from "./DeleteTestButton";
import { Card, T, tf } from "./TidUi";

export const testTime = (d: Date) => `${thDate(d, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} น.`;

type Who = { code: string; firstName: string; lastName: string; position: string | null; photoUrl: string | null; school?: string | null; club?: string | null };

// หัวหน้าสรุปผล: ใคร · ทดสอบอะไร · เมื่อไร · ใครกรอก
export function TestHeader({ p, title, at, by }: { p: Who; title: string; at: Date; by?: string }) {
  return (
    <section className={`${T.card} mb-4 flex flex-wrap items-center gap-5 p-5`}>
      <span className="relative grid h-24 w-20 flex-none place-items-center overflow-hidden rounded-lg bg-tid-raised text-3xl font-bold text-tid-dim">
        {p.photoUrl ? <Image src={p.photoUrl} alt="" fill sizes="80px" className="object-cover object-top" /> : p.firstName.slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-tid-muted">{title}</p>
        <h2 className="text-2xl font-bold leading-tight">{fullName(p)}</h2>
        <p className="mt-1 text-sm text-tid-muted">
          <span className={tf}>{p.code}</span> · {posLabel(p.position)}
          {(p.school ?? p.club) && ` · ${p.school ?? p.club}`}
        </p>
        <p className="mt-1 text-sm">
          บันทึกเมื่อ {testTime(at)}
          {by && <span className="text-tid-muted"> · {by}</span>}
        </p>
      </div>
      <PrintButton label="พิมพ์ / PDF" className={`${T.btn2} print:hidden`} />
    </section>
  );
}

// ผลที่บันทึกไว้ (ใหม่ → เก่า)
export function TestHistory({ rows, title = "ผลที่บันทึกไว้" }: { rows: { id: number; href: string; at: Date; note: string; score: string; remove?: "physical" | "mental" | "mine" }[]; title?: string }) {
  if (!rows.length) return null;
  return (
    <Card title={title} className="mt-6">
      <ul>
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2 border-b border-tid-line-soft last:border-0">
            <Link href={r.href} className="flex min-h-14 min-w-0 flex-1 items-center gap-4 py-2 hover:text-tid-gold-ink">
              <span className="min-w-0 flex-1">
                <b className="block text-sm">{testTime(r.at)}</b>
                <span className="block text-sm text-tid-muted">{r.note}</span>
              </span>
              <b className="flex-none text-sm">{r.score}</b>
              <ArrowRight aria-hidden className="h-4 w-4 flex-none text-tid-muted" />
            </Link>
            {r.remove && <DeleteTestButton id={r.id} kind={r.remove} when={testTime(r.at)} />}
          </li>
        ))}
      </ul>
    </Card>
  );
}
