import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ClipboardList, ExternalLink, Flag, Mail, ScanLine, Star, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { deleteEvent, setEventScouts } from "@/app/talent-id/manage/actions";
import { ENTRY_STATUS, GENDERS, REG_MODES, be, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventForm } from "@/components/talent-id/EventForm";
import { StatusBar } from "@/components/talent-id/StatusBar";
import { Card, PageHead, Pill, T, tf } from "@/components/talent-id/TidUi";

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
    { href: `/talent-id/manage/applicants${q}`, label: "ผู้สมัคร", value: total, note: `รอตรวจ ${counts.APPLIED ?? 0}`, icon: ClipboardList },
    { href: `/talent-id/manage/invites${q}`, label: "เรียกตัว / คำเชิญ", value: (counts.SELECTED ?? 0) + (counts.CONFIRMED ?? 0), note: `รอตอบรับ ${counts.SELECTED ?? 0}`, icon: Mail },
    { href: `/talent-id/manage/teams${q}`, label: "จัดทีม · พิมพ์", value: onList, note: `${ev.teamCount} ทีม`, icon: Flag },
    { href: `/talent-id/manage/checkin${q}`, label: "ลงทะเบียนหน้างาน", value: arrived, note: `จาก ${onList} คน`, icon: ScanLine },
    { href: `/talent-id/manage/scout${q}`, label: "ประเมิน Scout", value: evaluated, note: "ข้อมูลลับ", icon: Star },
  ];

  return (
    <>
      <Link href="/talent-id/manage/events" className="mb-3 inline-flex items-center gap-1.5 text-xs text-[#9aa2a7] hover:text-[#f2c62e]">
        <ArrowLeft className="h-4 w-4" /> อีเวนต์ทั้งหมด
      </Link>
      <PageHead
        eyebrow={`${ev.code} · ${kindLabel(ev.kind).toUpperCase()} · ${GENDERS[ev.gender as "M" | "F"]}`}
        title={ev.name}
        desc={`${ev.ageGroup}${ev.birthYearFrom ? ` (เกิด พ.ศ. ${be(ev.birthYearFrom)}${ev.birthYearTo && ev.birthYearTo !== ev.birthYearFrom ? `–${be(ev.birthYearTo)}` : ""})` : ""} · ${thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "long", year: "numeric" })} · ${sessionLabel(ev.session)}${ev.venue ? ` · ${ev.venue}` : ""}`}
        action={
          <Link href={`/talent-id/events/${ev.code}`} target="_blank" className={T.btn2}>
            <ExternalLink className="h-4 w-4" /> หน้าสาธารณะ
          </Link>
        }
      />
      <StatusBar ev={ev} />

      <div className="mt-[15px] grid grid-cols-2 gap-[13px] md:grid-cols-3 xl:grid-cols-5">
        {work.map((w) => (
          <Link key={w.href} href={w.href} className={`${T.card} group block p-[17px] transition-colors hover:border-[#6b5a1e]`}>
            <span className="flex items-center justify-between gap-2 text-[11px] text-[#9aa2a7]">
              {w.label}
              <w.icon className="h-4 w-4 text-[#f2c62e]" />
            </span>
            <span className={`${tf} my-[5px] block text-[29px] font-bold leading-tight group-hover:text-[#f2c62e]`}>{w.value}</span>
            <span className="text-[10px] text-[#f2c62e]">{w.note}</span>
          </Link>
        ))}
      </div>

      <div className="mt-[15px] grid gap-[15px] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div>
          <p className="mb-2 text-xs text-[#9aa2a7]">
            แก้ไขรายละเอียดอีเวนต์ · {REG_MODES[ev.regMode as keyof typeof REG_MODES]} · แก้ได้ทุกเมื่อ
          </p>
          <EventForm ev={ev} gender={ev.gender as "M" | "F"} />
        </div>
        <div className="space-y-[15px]">
          <Card title="สรุปรายชื่อ">
            {Object.entries(ENTRY_STATUS).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-[#2b3033] py-1.5 text-xs last:border-0">
                <span className="text-[#c2c7c8]">{v.label}</span>
                <b className={tf}>{counts[k] ?? 0}</b>
              </div>
            ))}
          </Card>
          {/* สเกาต์ประจำอีเวนต์: สเกาต์เห็นและประเมินได้เฉพาะอีเวนต์ที่ถูกเลือก */}
          <Card
            title="สเกาต์ประจำอีเวนต์"
            action={
              <Link href="/talent-id/manage/scouts" className="text-xs text-[#f2c62e] hover:underline">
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
                      <span className="truncate text-[11px] text-[#9aa2a7]">{s.user.email}</span>
                      {!s.user.isActive && <Pill tone="red">ระงับ</Pill>}
                    </label>
                  ))}
                </div>
                <button className={`${T.btn} mt-3`}>บันทึกสเกาต์</button>
              </ResultForm>
            ) : (
              <p className="text-xs text-[#9aa2a7]">ยังไม่มีบัญชีสเกาต์ — สร้างในเมนูบัญชีสเกาต์</p>
            )}
          </Card>
          <details className={`${T.card} p-[17px]`}>
            <summary className="cursor-pointer text-sm font-semibold text-[#ffaaaa]">ลบอีเวนต์นี้</summary>
            <form action={deleteEvent} className="mt-3">
              <input type="hidden" name="id" value={ev.id} />
              <p className="text-xs text-[#9aa2a7]">ลบพร้อมรายชื่อและผลประเมินทั้งหมดของอีเวนต์นี้ (ข้อมูลนักกีฬาในฐานข้อมูลยังอยู่)</p>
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
