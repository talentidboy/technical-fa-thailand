import { requireArea } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ResultForm } from "@/components/ui/ResultForm";
import { createScout, deleteScout, updateScout } from "@/app/talent-id/manage/actions";
import { GENDERS, thDate } from "@/lib/talent-id/constants";
import { Card, Empty, Field, PageHead, Pill, T } from "@/components/talent-id/TidUi";

// สเกาต์: สร้างบัญชี (แยกจากบัญชีเจ้าหน้าที่ · เข้าที่ /talent-id/scout/login) · เลือกอีเวนต์ที่แต่ละคนประเมินได้ · ระงับ/ตั้งรหัสผ่านใหม่
export default async function ScoutsPage() {
  await requireArea("talent");
  const [scouts, events] = await Promise.all([
    prisma.talentScout.findMany({
      include: { user: { select: { email: true, isActive: true, lastLoginAt: true } }, events: { select: { eventId: true } }, _count: { select: { events: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.talentEvent.findMany({ where: { status: { not: "DONE" } }, orderBy: [{ eventDate: "asc" }, { id: "asc" }], select: { id: true, name: true, code: true, gender: true, eventDate: true } }),
  ]);
  const evaluated = Object.fromEntries((await prisma.talentEvaluation.groupBy({ by: ["scoutId"], _count: true })).map((g) => [g.scoutId, g._count]));
  const eventChecks = (picked: number[]) =>
    events.length ? (
      <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-tid-line-mid bg-tid-field p-2">
        {events.map((e) => (
          <label key={e.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="event" value={e.id} defaultChecked={picked.includes(e.id)} className={T.check} />
            <span className="truncate">{e.name}</span>
            <span className="flex-none text-xs text-tid-muted">
              {GENDERS[e.gender as "M" | "F"]} · {thDate(e.eventDate)}
            </span>
          </label>
        ))}
      </div>
    ) : (
      <p className="text-xs text-tid-muted">ยังไม่มีอีเวนต์ที่กำลังดำเนินการ</p>
    );

  return (
    <>
      <PageHead title="บัญชีสเกาต์" desc="บัญชีสเกาต์แยกจากเจ้าหน้าที่ · สเกาต์เห็นและประเมินได้เฉพาะอีเวนต์ที่เลือกให้ · ลิงก์เข้าสู่ระบบ: /talent-id/scout/login" />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section className="space-y-3">
          {scouts.length ? (
            scouts.map((s) => (
              <details key={s.id} className={`${T.card} p-5`}>
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-bold">{s.name}</span>
                    <span className="block text-xs text-tid-muted">
                      {s.user.email} · เข้าระบบล่าสุด {s.user.lastLoginAt ? thDate(s.user.lastLoginAt) : "ยังไม่เคย"}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-1.5">
                    <Pill tone="gold">{s._count.events} อีเวนต์</Pill>
                    <Pill tone="blue">ประเมินแล้ว {evaluated[s.userId] ?? 0}</Pill>
                    {!s.user.isActive && <Pill tone="red">ระงับ</Pill>}
                  </span>
                </summary>
                <ResultForm action={updateScout} className="mt-4 space-y-3">
                  <input type="hidden" name="id" value={s.id} />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="ชื่อ">
                      <input name="name" defaultValue={s.name} className={T.input} />
                    </Field>
                    <Field label="เบอร์โทร">
                      <input name="phone" defaultValue={s.phone ?? ""} className={T.input} />
                    </Field>
                    <Field label="ตั้งรหัสผ่านใหม่ (เว้นว่าง = คงเดิม)">
                      <input name="password" type="password" minLength={8} autoComplete="new-password" className={T.input} />
                    </Field>
                  </div>
                  <div>
                    <p className={T.label}>อีเวนต์ที่ประเมินได้</p>
                    {eventChecks(s.events.map((e) => e.eventId))}
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="active" defaultChecked={s.user.isActive} className={T.check} /> เปิดใช้งานบัญชี
                  </label>
                  <button className={T.btn}>บันทึก</button>
                </ResultForm>
                <ResultForm action={deleteScout} quiet className="mt-3 border-t border-tid-line-mid pt-3">
                  <input type="hidden" name="id" value={s.id} />
                  <p className="mb-2 text-xs text-tid-muted">ลบบัญชีแล้วผลประเมินของสเกาต์คนนี้จะถูกลบด้วย — ถ้าต้องการเก็บผลไว้ให้ระงับบัญชีแทน</p>
                  <button className={T.btnDanger}>ลบบัญชีสเกาต์</button>
                </ResultForm>
              </details>
            ))
          ) : (
            <Card>
              <Empty>ยังไม่มีบัญชีสเกาต์</Empty>
            </Card>
          )}
        </section>
        <ResultForm action={createScout} resetOnSuccess successText="สร้างบัญชีสเกาต์แล้ว" className={`${T.card} h-fit space-y-3 p-5`}>
          <h3 className="text-[15px] font-bold">เพิ่มสเกาต์</h3>
          <Field label="ชื่อ - นามสกุล *">
            <input name="name" required className={T.input} />
          </Field>
          <Field label="อีเมล (ใช้เข้าสู่ระบบ) *">
            <input name="email" type="email" required className={T.input} />
          </Field>
          <Field label="รหัสผ่านเริ่มต้น (อย่างน้อย 8 ตัว) *">
            <input name="password" type="password" required minLength={8} autoComplete="new-password" className={T.input} />
          </Field>
          <Field label="เบอร์โทร">
            <input name="phone" className={T.input} />
          </Field>
          <div>
            <p className={T.label}>อีเวนต์ที่ประเมินได้</p>
            {eventChecks([])}
          </div>
          <button className={T.btn}>สร้างบัญชีสเกาต์</button>
        </ResultForm>
      </div>
    </>
  );
}
