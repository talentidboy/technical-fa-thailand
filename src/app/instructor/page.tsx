import { redirect } from "next/navigation";
import { requireInstructor } from "@/lib/auth";
import { InstructorWork } from "@/components/course/InstructorWork";

// พอร์ทัลของวิทยากรภายนอก — วิทยากรที่เป็นผู้ฝึกสอนในระบบใช้หน้าผู้ฝึกสอน (/me/teaching)
export default async function InstructorHome() {
  const { user, instructor } = await requireInstructor();
  if (user.role === "COACH") redirect("/me/teaching");
  return <InstructorWork instructor={instructor} password />;
}
