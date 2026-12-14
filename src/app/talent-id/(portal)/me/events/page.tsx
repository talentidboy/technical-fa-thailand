import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { applyToEvent } from "@/app/talent-id/account-actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { GENDERS, playerStatus } from "@/lib/talent-id/constants";
import { EventCard } from "@/components/talent-id/EventCard";
import { Card, Empty, EntryStatusPill, PageHead, T } from "@/components/talent-id/TidUi";

export const metadata = { title: "อีเวนต์ — Talent ID" };

// อีเวนต์ในหน้าของนักกีฬา: ที่สมัครได้ตอนนี้ (ตรงเพศ/รุ่น) · อีเวนต์ทั้งหมดของเพศเดียวกัน พร้อมสถานะของฉัน — กดดูรายละเอียดอยู่ในหน้าของนักกีฬาต่อ
export default async function MyEvents() {
  const { user, player } = await requirePlayer();
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
  const events = await prisma.talentEvent.findMany({
    where: { gender: player.gender, status: { not: "DRAFT" } },
    include: { entries: { where: { playerId: player.id } } },
    orderBy: [{ eventDate: { sort: "desc", nulls: "first" } }, { id: "desc" }],
  });
  const now = new Date();
  const fits = (ev: (typeof events)[number]) => (!ev.birthYearFrom || (player.birthYear ?? 0) >= ev.birthYearFrom) && (!ev.birthYearTo || (player.birthYear ?? 9999) <= ev.birthYearTo);
  const open = events.filter((ev) => ev.status === "OPEN" && ev.regMode === "APPLY" && (!ev.regCloseAt || ev.regCloseAt > now) && fits(ev) && !ev.entries.length);
  const href = (code: string) => `/talent-id/me/events/${code}`;

  return (
    <>
      <PageHead title="อีเวนต์" desc={`อีเวนต์ Talent ID ${GENDERS[player.gender as "M" | "F"]} · กดที่ชื่ออีเวนต์เพื่อดูรายละเอียด ทีม เบอร์ และประกาศรายชื่อ`} />

      <Card title="สมัครได้ตอนนี้">
        {open.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {open.map((ev) => (
              <EventCard
                key={ev.id}
                ev={ev}
                href={href(ev.code)}
                footer={
                  <ResultForm action={applyToEvent} quiet>
                    <input type="hidden" name="code" value={ev.code} />
                    <button className={`${T.btn} w-full`}>สมัครเข้าร่วม</button>
                  </ResultForm>
                }
              />
            ))}
          </div>
        ) : (
          <Empty>ตอนนี้ยังไม่มีอีเวนต์ที่ตรงกับรุ่นของคุณเปิดรับสมัคร</Empty>
        )}
      </Card>

      <Card title={`อีเวนต์ทั้งหมด (${events.length})`} className="mt-6">
        {events.length ? (
          <ul>
            {events.map((ev) => {
              const mine = ev.entries[0];
              const status = mine ? playerStatus(mine, ev) : null;
              return (
                <li key={ev.id} className="border-b border-tid-line-soft last:border-0">
                  <Link href={href(ev.code)} className="flex min-h-14 flex-wrap items-center justify-between gap-3 py-3 hover:text-tid-gold-ink">
                    <span className="min-w-0">
                      <b className="block">{ev.name}</b>
                      <small className="text-sm text-tid-muted">
                        {ev.ageGroup} · {ev.venue ?? "สนามแจ้งภายหลัง"}
                      </small>
                    </span>
                    {status ? <EntryStatusPill status={status} /> : <span className="text-sm text-tid-muted">ดูรายละเอียด</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>ยังไม่มีอีเวนต์</Empty>
        )}
      </Card>
    </>
  );
}
