import { coachName } from "@/lib/coach/name";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Sidebar } from "@/components/admin/Sidebar";
import { AdminTopBar } from "@/components/admin/AdminTopBar";

// แถบบนใช้แค่ชื่อผู้ฝึกสอน — ดึงเฉพาะช่องชื่อ ไม่ดึงทั้งแถว (ทุกหน้าในระบบจัดการโหลด layout นี้)
const COACH_NAME = { nameTh: true, surnameTh: true, nameEn: true, familyNameEn: true } as const;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "COACH") redirect("/me");

  const now = new Date();
  const ninetyDaysFromNow = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 90);

  const [
    pendingRequestCount,
    pendingRequests,
    expiringSoon,
    expiringSoonCount,
    renewalRequestCount,
    errorCount,
    trainingCount,
    interestCount,
  ] = await Promise.all([
    user.role === "ADMIN"
      ? prisma.profileEditRequest.count({ where: { status: "PENDING" } })
      : Promise.resolve(0),
    user.role === "ADMIN"
      ? prisma.profileEditRequest.findMany({
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, createdAt: true, coach: { select: COACH_NAME } },
        })
      : Promise.resolve([]),
    prisma.licenseRecord.findMany({
      where: { expireDate: { gte: now, lte: ninetyDaysFromNow } },
      orderBy: { expireDate: "asc" },
      take: 5,
      select: { id: true, coachId: true, licenseType: true, expireDate: true, coach: { select: COACH_NAME } },
    }),
    prisma.licenseRecord.count({
      where: { expireDate: { gte: now, lte: ninetyDaysFromNow } },
    }),
    user.role === "ADMIN" ? prisma.licenseRenewal.count({ where: { status: "PENDING" } }) : Promise.resolve(0),
    // ตารางบันทึก error อ่านไม่ได้ (เช่น ยังไม่สร้างตาราง) ต้องไม่ทำให้ทั้งหน้าแอดมินพัง
    user.role === "ADMIN" ? prisma.errorLog.count({ where: { resolved: false } }).catch(() => 0) : Promise.resolve(0),
    // งานอบรมที่รอ: ผู้สมัครรออนุมัติ + ผู้เข้าอบรมของรุ่นที่อบรมจบแล้วแต่ยังไม่ได้ผลผ่าน/ไม่ผ่าน
    user.role === "ADMIN"
      ? prisma.application.count({
          where: { OR: [{ status: "PENDING" }, { status: "APPROVED", courseSession: { endDate: { lt: now } } }] },
        })
      : Promise.resolve(0),
    user.role === "ADMIN"
      ? prisma.courseSessionInstructor.count({
          where: { status: "INTERESTED", session: { status: { not: "COMPLETED" }, OR: [{ endDate: null }, { endDate: { gte: now } }] } },
        })
      : Promise.resolve(0),
  ]);

  return (
    <div className="min-h-full bg-slate-50 lg:flex lg:h-full">
      <Sidebar
        email={user.email}
        role={user.role}
        pendingRequestCount={pendingRequestCount}
        renewalRequestCount={renewalRequestCount}
        errorCount={errorCount}
        trainingCount={trainingCount}
        interestCount={interestCount}
      />
      <main className="min-w-0 lg:h-screen lg:flex-1 lg:overflow-y-auto">
        <AdminTopBar
          role={user.role}
          expiringSoonCount={expiringSoonCount}
          expiringSoon={expiringSoon.map((r) => ({
            id: r.id,
            coachId: r.coachId,
            coachName: coachName(r.coach),
            licenseType: r.licenseType,
            expireDate: r.expireDate,
          }))}
          pendingRequestCount={pendingRequestCount}
          pendingRequests={pendingRequests.map((r) => ({
            id: r.id,
            coachName: coachName(r.coach),
            createdAt: r.createdAt,
          }))}
        />
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-10 sm:py-10">{children}</div>
      </main>
    </div>
  );
}
