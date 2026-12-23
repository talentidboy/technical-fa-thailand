import { prisma } from "../prisma";
import { sendEmail } from "../email";
import { createNotifications, sendNotificationEmails } from "../coach/notify";
import { ASSIGNMENT_ROLE } from "./instructors";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// แจ้งวิทยากรที่ได้รับมอบหมาย: วิทยากรที่เป็นผู้ฝึกสอน = กล่องแจ้งเตือนใน /me + อีเมล · วิทยากรภายนอก = อีเมล
// ส่งไม่ได้ไม่ถือว่าการมอบหมายล้มเหลว
export async function tellAssigned(instructorId: number, label: string, role: string) {
  const as = ASSIGNMENT_ROLE[role] ?? "วิทยากร";
  try {
    const i = await prisma.instructor.findUnique({ where: { id: instructorId }, select: { email: true, name: true, coachId: true } });
    if (i?.coachId) {
      const ids = await createNotifications([{ coachId: i.coachId, type: "INSTRUCTOR_ASSIGNED", title: `ได้รับมอบหมายเป็น${as} — ${label}`, body: "ดูวัน สถานที่ และทีมวิทยากรได้ในเมนู “งานวิทยากร”", href: "/me/teaching" }]);
      await sendNotificationEmails(ids);
    } else if (i?.email) {
      await sendEmail({
        to: i.email,
        subject: `ได้รับมอบหมายเป็น${as} — ${label}`,
        html: `<p>เรียน ${esc(i.name)}</p><p>ศูนย์อบรมผู้ฝึกสอน สมาคมกีฬาฟุตบอลแห่งประเทศไทย ขอแจ้งว่าท่านได้รับมอบหมายเป็น${as} <b>${esc(label)}</b></p><p>ดูรายละเอียดได้ที่พอร์ทัลวิทยากร</p>`,
      });
    }
  } catch {
    // ไม่มีระบบอีเมล / ส่งไม่สำเร็จ — ข้าม
  }
}
