import { requireArea } from "@/lib/auth";
import Link from "next/link";
import { Copy, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { deleteEvent, duplicateEvent, setEventScouts } from "@/app/talent-id/manage/actions";
import { REG_MODES } from "@/lib/talent-id/constants";
import { hubEvent } from "@/lib/talent-id/event-hub";
import { EventForm } from "@/components/talent-id/EventForm";
import { Card, Field, Pill, T } from "@/components/talent-id/TidUi";

// ตั้งค่าในกล่องอีเวนต์: แก้รายละเอียด · สเกาต์ประจำอีเวนต์ · ทำสำเนา (จัดรอบใหม่/จังหวัดอื่นด้วยค่าเดิม) · ลบ
export default async function EventSettings({ params }: { params: Promise<{ id: string }> }) {
  await requireArea("talent");
  const ev = await hubEvent((await params).id);
  const scouts = await prisma.talentScout.findMany({
    include: { user: { select: { email: true, isActive: true } }, events: { where: { eventId: ev.id }, select: { eventId: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div>
        <h3 className="text-base font-semibold">รายละเอียดอีเวนต์</h3>
        <p className="mb-4 mt-1 text-sm text-tid-muted">{REG_MODES[ev.regMode as keyof typeof REG_MODES]} · แก้ได้ทุกเมื่อ</p>
        <EventForm ev={ev} gender={ev.gender as "M" | "F"} />
      </div>
      <div className="space-y-6">
        {/* สเกาต์ประจำอีเวนต์: สเกาต์เห็นและประเมินได้เฉพาะอีเวนต์ที่ถูกเลือก */}
        <Card
          title="สเกาต์ประจำอีเวนต์"
          action={
            <Link href="/talent-id/manage/scouts" className="inline-flex min-h-10 items-center text-sm text-tid-muted underline decoration-tid-underline underline-offset-4 hover:text-tid-text">
              จัดการบัญชีสเกาต์
            </Link>
          }
        >
          {scouts.length ? (
            <ResultForm action={setEventScouts} successText="บันทึกสเกาต์ประจำอีเวนต์แล้ว">
              <input type="hidden" name="eventId" value={ev.id} />
              <div className="max-h-56 space-y-1.5 overflow-y-auto">
                {scouts.map((s) => (
                  <label key={s.id} className="flex min-h-9 items-center gap-2 text-sm">
                    <input type="checkbox" name="scout" value={s.id} defaultChecked={s.events.length > 0} className={T.check} />
                    <span className="truncate">{s.name}</span>
                    <span className="truncate text-xs text-tid-dim">{s.user.email}</span>
                    {!s.user.isActive && <Pill tone="red">ระงับ</Pill>}
                  </label>
                ))}
              </div>
              <button className={`${T.btn} mt-3`}>บันทึกสเกาต์</button>
            </ResultForm>
          ) : (
            <p className="text-sm text-tid-muted">ยังไม่มีบัญชีสเกาต์ — สร้างในเมนูบัญชีสเกาต์</p>
          )}
        </Card>
        {/* ทำสำเนา: ได้อีเวนต์ฉบับร่างใหม่ รายละเอียดเดิม ไม่มีรายชื่อ */}
        <Card title="ทำสำเนาอีเวนต์">
          <p className="-mt-2 mb-3 text-sm text-tid-muted">จัดรอบใหม่หรือที่จังหวัดอื่นด้วยรายละเอียดเดิม — ได้อีเวนต์ฉบับร่างใหม่ ไม่มีรายชื่อติดไป</p>
          <form action={duplicateEvent} className="space-y-3">
            <input type="hidden" name="id" value={ev.id} />
            <Field label="ชื่ออีเวนต์ใหม่">
              <input name="name" defaultValue={`${ev.name} (สำเนา)`} className={T.input} />
            </Field>
            <Field label="วันงานใหม่">
              <input name="eventDate" type="date" className={T.input} />
            </Field>
            <label className="flex min-h-9 items-center gap-2 text-sm">
              <input type="checkbox" name="copyScouts" defaultChecked className={T.check} /> ใช้สเกาต์ประจำอีเวนต์ชุดเดิม
            </label>
            <button className={T.btn2}>
              <Copy className="h-4 w-4" /> ทำสำเนา
            </button>
          </form>
        </Card>
        <details className="rounded-xl border border-tid-danger-line p-5">
          <summary className="cursor-pointer text-sm font-semibold text-tid-red">ลบอีเวนต์นี้</summary>
          <form action={deleteEvent} className="mt-3">
            <input type="hidden" name="id" value={ev.id} />
            <p className="text-sm text-tid-muted">ลบพร้อมรายชื่อและผลประเมินทั้งหมดของอีเวนต์นี้ (ข้อมูลนักกีฬาในฐานข้อมูลยังอยู่)</p>
            <button className={`${T.btnDanger} mt-3`}>
              <Trash2 className="h-4 w-4" /> ยืนยันลบอีเวนต์
            </button>
          </form>
        </details>
      </div>
    </div>
  );
}
