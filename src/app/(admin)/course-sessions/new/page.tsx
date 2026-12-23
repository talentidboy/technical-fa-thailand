import { prisma } from "@/lib/prisma";
import { requireCoachManagerPage } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { SessionForm } from "@/components/course/SessionForm";

export const metadata = { title: "เปิดรุ่นอบรมใหม่ | ศูนย์อบรมผู้ฝึกสอน" };

export default async function NewSessionPage() {
  await requireCoachManagerPage();
  const [generalCourses, instructors] = await Promise.all([
    prisma.course.findMany({ where: { courseType: "GENERAL" }, orderBy: { title: "asc" }, select: { id: true, title: true } }),
    prisma.instructor.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, maxLevel: true } }),
  ]);
  return (
    <div>
      <PageHeader back={{ href: "/course-sessions", label: "รุ่นอบรมทั้งหมด" }} title="เปิดรุ่นอบรมใหม่" description="บันทึกแล้วได้ลิงก์รับสมัครไปประกาศทันที" />
      <SessionForm generalCourses={generalCourses} instructors={instructors} suggestedName={`รุ่นที่ 1/${new Date().getFullYear() + 543}`} />
    </div>
  );
}
