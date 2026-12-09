import { Loader2 } from "lucide-react";
import { PageHeader, Tabs } from "@/components/admin/ui";
import { DASHBOARD_TABS } from "../tabs";

// กดแท็บ "รายงานเชิงลึก" แล้วขึ้นหน้านี้ทันทีระหว่างรอข้อมูล — เดิมหน้าเก่าค้างอยู่จนข้อมูลมาครบ ดูเหมือนกดไม่ติด
// เปลี่ยนตัวกรองในหน้ารายงานไม่ขึ้นหน้านี้ (ยังเป็นหน้าเดิมที่จางลงระหว่างรอ) เพราะเป็นการเปลี่ยนแค่ค่าค้นหาใน URL
export default function Loading() {
  return (
    <div className="space-y-6">
      <div>
        <PageHeader title="แดชบอร์ด" description="กรองและสำรวจข้อมูลผู้ฝึกสอนทั้งระบบ" />
        <Tabs tabs={DASHBOARD_TABS} active="report" />
      </div>
      <div className="space-y-4" aria-busy="true">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" aria-hidden />
            กำลังโหลดรายงาน…
          </p>
          <div className="mt-4 h-9 rounded-lg bg-slate-100" />
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-20 rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-64 rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}
