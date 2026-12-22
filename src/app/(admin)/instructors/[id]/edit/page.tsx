import { canManage } from "@/lib/auth/permissions";
import { notFound, redirect } from "next/navigation";
import { parseId } from "@/lib/route-id";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { updateInstructor } from "../../actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { InstructorFields } from "@/components/course/InstructorFields";
import { PageHeader, Panel, btn } from "@/components/admin/ui";

export default async function EditInstructorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const instructorId = parseId(id);
  if (instructorId == null) notFound();
  const [instructor, user] = await Promise.all([prisma.instructor.findUnique({ where: { id: instructorId } }), getCurrentUser()]);
  if (!instructor) notFound();
  if (!user || !canManage(user, "coach")) redirect(`/instructors/${instructorId}`);

  return (
    <div className="max-w-3xl">
      <PageHeader back={{ href: `/instructors/${instructor.id}`, label: instructor.name }} title="แก้ไขข้อมูลวิทยากร" />
      <Panel>
        <ResultForm action={updateInstructor} className="space-y-6">
          <input type="hidden" name="id" value={instructor.id} />
          <InstructorFields d={instructor} />
          <button className={btn.primary}>บันทึกการแก้ไข</button>
        </ResultForm>
      </Panel>
    </div>
  );
}
