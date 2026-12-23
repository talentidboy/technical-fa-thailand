import crypto from "node:crypto";
import { prisma } from "../prisma";
import { notifyCoaches, type NotificationInput } from "../coach/notify";

// ยืนยันเข้าร่วมหลังได้รับคัดเลือก: สร้างลิงก์เฉพาะคน แล้วส่งอีเมล + แจ้งในระบบให้กดยืนยันว่ามาอบรมได้ (/apply/confirm/<รหัส>)

export const newConfirmToken = () => crypto.randomBytes(24).toString("base64url");
export const confirmPath = (token: string) => `/apply/confirm/${token}`;

const day = (d: Date) => d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "long", year: "numeric" });

type SessionInfo = { name: string; venue: string | null; startDate: Date | null; endDate: Date | null; confirmDays: number; course: { title: string } };

// ต้องขอยืนยันเฉพาะรุ่นที่ยังไม่เริ่มอบรม
export const needsConfirm = (s: { startDate: Date | null; endDate: Date | null; status: string }, now = new Date()) =>
  s.status !== "COMPLETED" && (s.startDate ? s.startDate > now : !s.endDate || s.endDate > now);

export async function requestConfirmation(apps: { id: number; coachId: number }[], s: SessionInfo) {
  if (apps.length === 0) return;
  const now = new Date();
  const limit = new Date(now.getTime() + s.confirmDays * 86_400_000);
  const confirmDeadline = s.startDate && s.startDate < limit ? s.startDate : limit;
  const label = `${s.course.title} ${s.name}`;
  const rows = apps.map((a) => ({ ...a, token: newConfirmToken() }));
  await prisma.$transaction(
    rows.map((r) =>
      prisma.application.update({
        where: { id: r.id },
        data: { confirmStatus: "PENDING", confirmToken: r.token, confirmRequestedAt: now, confirmDeadline, confirmedAt: null },
      }),
    ),
  );
  const when = s.startDate ? `อบรม ${day(s.startDate)}${s.endDate ? ` – ${day(s.endDate)}` : ""}` : null;
  await notifyCoaches(
    rows.map(
      (r): NotificationInput => ({
        coachId: r.coachId,
        type: "CONFIRM_REQUEST",
        title: `ได้รับคัดเลือกเข้าอบรม ${label} — กรุณายืนยันเข้าร่วม`,
        body: [when, s.venue ? `สถานที่ ${s.venue}` : null, `กดยืนยันว่ามาอบรมได้หรือไม่ ภายใน ${day(confirmDeadline)}`].filter(Boolean).join(" · "),
        href: confirmPath(r.token),
      }),
    ),
  );
}
