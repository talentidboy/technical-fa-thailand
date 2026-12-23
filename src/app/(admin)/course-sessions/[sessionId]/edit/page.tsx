import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireCoachManagerPage } from "@/lib/auth";
import { parseId } from "@/lib/route-id";
import { toDateInput } from "@/lib/course/workflow";
import { PageHeader } from "@/components/admin/ui";
import { SessionForm } from "@/components/course/SessionForm";

export const metadata = { title: "แก้ไขรุ่นอบรม | ศูนย์อบรมผู้ฝึกสอน" };

export default async function EditSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  await requireCoachManagerPage();
  const id = parseId((await params).sessionId);
  const s = id ? await prisma.courseSession.findUnique({ where: { id }, include: { course: { select: { title: true } } } }) : null;
  if (!s) notFound();
  return (
    <div>
      <PageHeader back={{ href: `/course-sessions/${s.id}`, label: `${s.course.title} ${s.name}` }} title="แก้ไขรายละเอียดรุ่น" />
      <SessionForm
        defaults={{
          id: s.id,
          courseTitle: s.course.title,
          name: s.name,
          venue: s.venue ?? "",
          mapUrl: s.mapUrl ?? "",
          capacity: s.capacity?.toString() ?? "",
          totalHours: s.totalHours?.toString() ?? "",
          fee: s.fee ?? "",
          startDate: toDateInput(s.startDate),
          endDate: toDateInput(s.endDate),
          applicationOpenDate: toDateInput(s.applicationOpenDate),
          applicationDeadline: toDateInput(s.applicationDeadline),
          confirmDays: String(s.confirmDays),
          description: s.description ?? "",
          schedule: s.schedule ?? "",
          qualifications: s.qualifications ?? "",
          documents: s.documents ?? "",
          contactName: s.contactName ?? "",
          contactTel: s.contactTel ?? "",
          contactLine: s.contactLine ?? "",
          instructorsNeeded: s.instructorsNeeded?.toString() ?? "",
        }}
      />
    </div>
  );
}
