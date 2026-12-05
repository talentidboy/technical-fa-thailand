import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { adminGender } from "@/lib/talent-id/data";
import { GENDERS, kindLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { EventPicker } from "./ClientBits";
import { Card, Empty, EventStatusPill, Field, T } from "./TidUi";

// หน้าทำงานของเจ้าหน้าที่ที่ต้องเลือกอีเวนต์ก่อน (ผู้สมัคร · คำเชิญ · จัดทีม · ลงทะเบียน · ประเมิน)
// ?event= ถ้าไม่ระบุ → อีเวนต์ที่ยังไม่จบที่ใกล้ที่สุดของฐานข้อมูลที่เลือก (ชาย/หญิง)
export async function workspaceEvent(raw?: string) {
  const gender = await adminGender();
  const list = await prisma.talentEvent.findMany({
    where: { gender },
    orderBy: [{ eventDate: "desc" }, { id: "desc" }],
    select: { id: true, name: true, ageGroup: true, eventDate: true, status: true },
  });
  const want = Number(raw);
  let ev = Number.isInteger(want) && want > 0 ? await prisma.talentEvent.findUnique({ where: { id: want } }) : null;
  if (!ev) {
    const live = list.filter((e) => e.status !== "DONE").sort((a, b) => (a.eventDate?.getTime() ?? Infinity) - (b.eventDate?.getTime() ?? Infinity));
    const pick = live[0] ?? list[0];
    ev = pick ? await prisma.talentEvent.findUnique({ where: { id: pick.id } }) : null;
  }
  const options = list.map((e) => ({ id: e.id, label: `${e.name} · ${e.ageGroup} · ${thDate(e.eventDate)}` }));
  if (ev && !list.some((e) => e.id === ev.id)) options.unshift({ id: ev.id, label: `${ev.name} · ${GENDERS[ev.gender as "M" | "F"]}` });
  return { gender, ev, options };
}

export type WorkEvent = NonNullable<Awaited<ReturnType<typeof workspaceEvent>>["ev"]>;

// แถบเลือกอีเวนต์ (ไม่มีกรอบ — เส้นใต้แบ่งจากเนื้อหา) + ข้อมูลย่อของอีเวนต์ + ช่องเพิ่มเติมของแต่ละหน้า
export function EventBar({ ev, options, children }: { ev: WorkEvent | null; options: { id: number; label: string }[]; children?: React.ReactNode }) {
  return (
    <div className="mb-6 border-b border-[#23282b] pb-5">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="อีเวนต์ที่กำลังทำงาน" className="w-full max-w-xl">
          <EventPicker events={options} value={ev?.id} className={T.input} />
        </Field>
        {children}
      </div>
      {ev && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[#9aa2a7]">
          <EventStatusPill status={ev.status} />
          <span>
            {kindLabel(ev.kind)} · {GENDERS[ev.gender as "M" | "F"]} {ev.ageGroup} · {thDate(ev.eventDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} ·{" "}
            {sessionLabel(ev.session)}
            {ev.venue ? ` · ${ev.venue}` : ""}
          </span>
          <Link
            href={`/talent-id/manage/events/${ev.id}`}
            className="inline-flex min-h-10 items-center gap-1 font-semibold text-[#f5f5f1] underline decoration-[#4a5156] underline-offset-4 hover:decoration-[#f2c62e]"
          >
            ตั้งค่าอีเวนต์ <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

export function NoEvent() {
  return (
    <Card>
      <Empty>
        ยังไม่มีอีเวนต์ในฐานข้อมูลนี้
        <span className="mt-3 block">
          <Link href="/talent-id/manage/events/new" className={T.btn}>
            <Plus className="h-4 w-4" /> สร้างอีเวนต์
          </Link>
        </span>
      </Empty>
    </Card>
  );
}
