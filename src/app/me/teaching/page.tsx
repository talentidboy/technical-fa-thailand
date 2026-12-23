import { redirect } from "next/navigation";
import { getInstructorUser, requireCoach } from "@/lib/auth";
import { InstructorWork } from "@/components/course/InstructorWork";

export const metadata = { title: "งานวิทยากร | ศูนย์อบรมผู้ฝึกสอน" };

// งานวิทยากรของผู้ฝึกสอน — เฉพาะคนที่แอดมินดึงมาเป็นวิทยากร
export default async function TeachingPage() {
  await requireCoach();
  const me = await getInstructorUser();
  if (!me) redirect("/me");
  return <InstructorWork instructor={me.instructor} />;
}
