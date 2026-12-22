// โครงหน้าระหว่างรอข้อมูลของหน้าในระบบจัดการ (loading.tsx) — ขึ้นทันทีที่กดเปลี่ยนหน้า แทนหน้าเดิมค้างอยู่จนข้อมูลมาครบ
// ขนาดตามหน้าจริง: หัวหน้า (ชื่อ 1.7rem + คำอธิบาย + mb-8 แบบ PageHeader) แล้วตามด้วยกล่องรายการ · ไม่มีวงหมุนกลางจอ
// rows = จำนวนแถวในกล่อง · cards = แถวการ์ดสรุปตัวเลขด้านบน (หน้าแรก/แดชบอร์ด)
export function PageSkeleton({ rows = 8, cards = 0, back = false }: { rows?: number; cards?: number; back?: boolean }) {
  return (
    <div aria-busy="true" aria-label="กำลังโหลด" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">กำลังโหลด…</span>
      <header className="mb-8">
        {back && <div className="mb-4 h-5 w-28 rounded bg-slate-200/80" />}
        <div className="h-[2.1rem] w-64 max-w-full rounded-lg bg-slate-200/80" />
        <div className="mt-2 h-5 w-96 max-w-full rounded bg-slate-200/60" />
      </header>
      {cards > 0 && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: cards }, (_, i) => (
            <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="h-12 border-b border-slate-100 bg-slate-50/60" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex h-16 items-center gap-4 border-b border-slate-100 px-5 last:border-0">
            <div className="h-9 w-9 flex-none rounded-full bg-slate-100" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3.5 rounded bg-slate-100" style={{ width: `${55 - ((i * 13) % 25)}%` }} />
              <div className="h-3 w-1/4 rounded bg-slate-100/80" />
            </div>
            <div className="hidden h-8 w-20 flex-none rounded-lg bg-slate-100 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
