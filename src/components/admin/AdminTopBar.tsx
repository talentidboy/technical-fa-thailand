import Link from "next/link";
import { Search, UserPlus, Bell } from "lucide-react";
import { PathGate } from "@/components/admin/PathGate";
import { btn } from "@/components/admin/ui";
import { LICENSE_TYPES, labelFor } from "@/lib/constants";

type ExpiringLicense = {
  id: number;
  coachId: number;
  coachName: string;
  licenseType: string;
  expireDate: Date | null;
};

type PendingRequest = {
  id: number;
  coachName: string;
  createdAt: Date;
};

function formatDate(date: Date) {
  return date.toLocaleDateString("th-TH", { day: "numeric", month: "short" });
}

// แถบบนของศูนย์อบรมผู้ฝึกสอน: ค้นหาผู้ฝึกสอนจากทุกหน้า · เพิ่มผู้ฝึกสอน · การแจ้งเตือน
// (หน้ารายชื่อผู้ฝึกสอนมีช่องค้นหาของตัวเองอยู่แล้ว จึงซ่อนช่องค้นหาที่นี่)
export function AdminTopBar({
  manager,
  expiringSoonCount,
  expiringSoon,
  pendingRequestCount,
  pendingRequests,
}: {
  manager: boolean;
  expiringSoonCount: number;
  expiringSoon: ExpiringLicense[];
  pendingRequestCount: number;
  pendingRequests: PendingRequest[];
}) {
  const notificationCount = expiringSoonCount + (manager ? pendingRequestCount : 0);

  return (
    <div className="border-b border-slate-200 bg-white print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-10">
        <PathGate except={["/coaches"]}>
          <form action="/coaches" className="relative min-w-0 max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="q"
              aria-label="ค้นหาผู้ฝึกสอน"
              placeholder="ค้นหาผู้ฝึกสอน — ชื่อ, ID AFC, สโมสร"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0a4a75] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a4a75]/15"
            />
          </form>
        </PathGate>

        <div className="ml-auto flex flex-none items-center gap-2">
          <PathGate except={["/coaches"]}>
            {manager && (
              <Link href="/coaches?new=1" className={btn.primary}>
                <UserPlus className="h-4 w-4" />
                <span className="hidden sm:inline">เพิ่มผู้ฝึกสอน</span>
              </Link>
            )}
          </PathGate>

          <div className="group relative">
            <button type="button" aria-label="การแจ้งเตือน" className={`${btn.ghost} relative w-9 px-0`}>
              <Bell className="h-4.5 w-4.5" />
              {notificationCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              )}
            </button>
            <div className="invisible absolute right-0 z-30 mt-2 max-h-96 w-80 overflow-y-auto rounded-xl border border-slate-200 bg-white opacity-0 shadow-lg transition-all group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              {manager && (
                <>
                  <p className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500">คำขอแก้ไขข้อมูลที่รอตรวจสอบ ({pendingRequestCount})</p>
                  {pendingRequests.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-slate-400">ไม่มีคำขอค้างอยู่</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {pendingRequests.map((r) => (
                        <li key={r.id}>
                          <Link href="/requests" className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50">
                            <span className="truncate text-sm text-slate-700">{r.coachName}</span>
                            <span className="ml-auto flex-none text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
              <p className="border-y border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500">ใบอนุญาตใกล้หมดอายุ ({expiringSoonCount})</p>
              {expiringSoon.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-400">ไม่มีใบอนุญาตที่ใกล้หมดอายุ</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {expiringSoon.map((r) => (
                    <li key={r.id}>
                      <Link href={`/coaches/${r.coachId}`} className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-slate-50">
                        <span className="truncate text-sm text-slate-700">{r.coachName}</span>
                        <span className="ml-auto flex-none text-xs text-slate-400">{labelFor(LICENSE_TYPES, r.licenseType)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link href="/dashboard#expiring" className="block border-t border-slate-100 px-4 py-2.5 text-center text-xs font-medium text-indigo-600 hover:bg-slate-50">
                ดูทั้งหมด
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
