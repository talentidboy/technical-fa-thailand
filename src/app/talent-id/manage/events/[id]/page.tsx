import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { deleteEvent, setEventScouts } from "@/app/talent-id/manage/actions";
import { ENTRY_STATUS, GENDERS, REG_MODES, be, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventForm } from "@/components/talent-id/EventForm";
import { StatusBar } from "@/components/talent-id/StatusBar";
import { Card, Figures, PageHead, Pill, T, tf } from "@/components/talent-id/TidUi";

// ตั้งค่าอีเวนต์: สถานะ (กดขั้นไหนก็ได้) · ตัวเลขรายชื่อ · ทางลัดไปหน้าทำงานของอีเวนต์นี้ · แก้ไขรายละเอียด · สเกาต์ประจำอีเวนต์ · ลบ
// ลิงก์เดิมแบบแท็บ (?tab=entries|teams|checkin|scout) พาไปหน้าทำงานใหม่
const LEGACY: Record<string, string> = { entries: "applicants", teams: "teams", checkin: "checkin", scout: "scout" };

export default async function EventSettings({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const id = Number((await params).id);
  const { tab } = await searchParams;
  if (tab && LEGACY[tab]) redirect(`/talent-id/manage/${LEGACY[tab]}?event=${id}`);
  const ev = Number.isInteger(id) ? await prisma.talentEvent.findUnique({ where: { id } }) : null;
  if (!ev) notFound();
  const [groups, arrived, evaluated, scouts] = await Promise.all([
    prisma.talentEntry.groupBy({ by: ["status"], where: { eventId: id }, _count: true }),
    prisma.talentEntry.count({ where: { eventId: id, checkedInAt: { not: null } } }),
    prisma.talentEntry.count({ where: { eventId: id, evaluations: { some: {} } } }),
    prisma.talentScout.findMany({ include: { user: { select: { email: true, isActive: true } }, events: { where: { eventId: id }, select: { eventId: true } } }, orderBy: { name: "asc" } }),
  ]);
  const counts = Object.fromEntries(groups.map((g) => [g.status, g._count]));
  const total = groups.reduce((a, g) => a + g._count, 0);
  const onList = (counts.APPLIED ?? 0) + (counts.SELECTED ?? 0) + (counts.CONFIRMED ?? 0);
  const q = `?event=${id}`;
  const work = [
    { href: `/talent-id/manage/applicants${q}`, label: "ผู้สมัคร", value: total, note: `รอตรวจ ${counts.APPLIED ?? 0}` },
    { href: `/talent-id/manage/invites${q}`, label: "เรียกตัว / คำเชิญ", value: (counts.SELECTED ?? 0) + (counts.CONFIRMED ?? 0), note: `รอตอบรับ ${counts.SELECTED ?? 0}` },
    { href: `/talent-id/manage/teams${q}`, label: "จัดทีม · พิมพ์", value: onList, note: `${ev.teamCount} ทีม` },
    { href: `/talent-id/manage/checkin${q}`, label: "ลงทะเบียนหน้างาน", value: arrived, note: `จาก ${onList} คน` },
    { href: `/talent-id/manage/scout${q}`, label: "ประเมิน Scout", value: evaluated, note: "ข้อมูลลับ" },
  ];

  return (
    <>
      <Link href="/talent-id/manage/events" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-[#9aa2a7] hover:text-[#f5f5f1]">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
      </Link>
      <PageHead
        title={ev.name}
        desc={`${ev.code} · ${kindLabel(ev.kind)} · ${GENDERS[ev.gender as "M" | "F"]} ${ev.ageGroup}${ev.birthYearFrom ? ` (เกิด พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""})` : ""} · ${thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "long", year: "numeric" })} · ${sessionLabel(ev.session)}${ev.venue ? ` · ${ev.venue}` : ""}`}
        action={
          <Link href={`/talent-id/events/${ev.code}`} target="_blank" className={T.btn2}>
            <ExternalLink className="h-4 w-4" /> หน้าสาธารณะ
          </Link>
        }
      />
      <StatusBar ev={ev} />

      <Figures className="mt-6" items={work.map((w) => ({ label: w.label, value: w.value, sub: w.note, href: w.href }))} />

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <h3 className="text-base font-semibold">รายละเอียดอีเวนต์</h3>
          <p className="mb-4 mt-1 text-sm text-[#9aa2a7]">{REG_MODES[ev.regMode as keyof typeof REG_MODES]} · แก้ได้ทุกเมื่อ</p>
          <EventForm ev={ev} gender={ev.gender as "M" | "F"} />
        </div>
        <div className="space-y-6">
          <Card title="สรุปรายชื่อ">
            {Object.entries(ENTRY_STATUS).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-[#23282b] py-2 text-sm last:border-0">
                <span className="text-[#c2c7c8]">{v.label}</span>
                <b className={tf}>{counts[k] ?? 0}</b>
              </div>
            ))}
          </Card>
          {/* สเกาต์ประจำอีเวนต์: สเกาต์เห็นและประเมินได้เฉพาะอีเวนต์ที่ถูกเลือก */}
          <Card
            title="สเกาต์ประจำอีเวนต์"
            action={
              <Link href="/talent-id/manage/scouts" className="inline-flex min-h-10 items-center text-sm text-[#9aa2a7] underline decoration-[#4a5156] underline-offset-4 hover:text-[#f5f5f1]">
                จัดการบัญชีสเกาต์
              </Link>
            }
          >
            {scouts.length ? (
              <ResultForm action={setEventScouts} successText="บันทึกสเกาต์ประจำอีเวนต์แล้ว">
                <input type="hidden" name="eventId" value={ev.id} />
                <div className="max-h-56 space-y-1.5 overflow-y-auto">
                  {scouts.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="scout" value={s.id} defaultChecked={s.events.length > 0} className={T.check} />
                      <span className="truncate">{s.name}</span>
                      <span className="truncate text-xs text-[#8b9499]">{s.user.email}</span>
                      {!s.user.isActive && <Pill tone="red">ระงับ</Pill>}
                    </label>
                  ))}
                </div>
                <button className={`${T.btn} mt-3`}>บันทึกสเกาต์</button>
              </ResultForm>
            ) : (
              <p className="text-sm text-[#9aa2a7]">ยังไม่มีบัญชีสเกาต์ — สร้างในเมนูบัญชีสเกาต์</p>
            )}
          </Card>
          <details className="rounded-xl border border-[#3a2a2c] p-5">
            <summary className="cursor-pointer text-sm font-semibold text-[#ffaaaa]">ลบอีเวนต์นี้</summary>
            <form action={deleteEvent} className="mt-3">
              <input type="hidden" name="id" value={ev.id} />
              <p className="text-sm text-[#9aa2a7]">ลบพร้อมรายชื่อและผลประเมินทั้งหมดของอีเวนต์นี้ (ข้อมูลนักกีฬาในฐานข้อมูลยังอยู่)</p>
              <button className={`${T.btnDanger} mt-3`}>
                <Trash2 className="h-4 w-4" /> ยืนยันลบอีเวนต์
              </button>
            </form>
          </details>
        </div>
      </div>
    </>
  );
}
