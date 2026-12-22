import { Resend } from "resend";

// EMAIL_DISABLED=1 = ปิดการส่งอีเมลทั้งหมด (ชุดทดสอบตั้งไว้ กันส่งอีเมลจริงไปยังที่อยู่ในข้อมูลทดสอบ)
const resend = process.env.RESEND_API_KEY && process.env.EMAIL_DISABLED !== "1" ? new Resend(process.env.RESEND_API_KEY) : null;

export function isEmailConfigured() {
  return resend !== null;
}

// EMAIL_FROM ควรเป็นที่อยู่บนโดเมนที่ verify กับ Resend แล้ว (เช่น "FA Thailand Technical <noreply@fathailand.org>")
// ถ้ายังไม่ verify โดเมน ใช้ sandbox "onboarding@resend.dev" ได้ชั่วคราว แต่จะส่งได้เฉพาะอีเมลของเจ้าของบัญชี Resend เท่านั้น
// รอ Resend ได้นานสุด 10 วินาที — เกินนี้แจ้ง "ส่งไม่สำเร็จ" แทนค้างทั้งหน้า (idempotencyKey กันฉบับซ้ำเมื่อกดลองใหม่)
const SEND_TIMEOUT_MS = 10_000;

export async function sendEmail({ to, subject, html, idempotencyKey }: { to: string; subject: string; html: string; idempotencyKey?: string }) {
  // ชุดทดสอบ: เก็บอีเมลเป็นไฟล์แทนการส่งจริง (ไม่ทำงานบน Vercel)
  if (process.env.EMAIL_OUTBOX_DIR && !process.env.VERCEL) {
    const { mkdir, writeFile } = await import("node:fs/promises");
    await mkdir(/*turbopackIgnore: true*/ process.env.EMAIL_OUTBOX_DIR, { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ `${process.env.EMAIL_OUTBOX_DIR}/${Date.now()}-${crypto.randomUUID()}.json`, JSON.stringify({ to, subject, html }));
    return;
  }
  if (!resend) {
    throw new Error("EMAIL_NOT_CONFIGURED");
  }
  const from = process.env.EMAIL_FROM || "FA Thailand Technical <onboarding@resend.dev>";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const { error } = await Promise.race([
    resend.emails.send({ from, to, subject, html }, idempotencyKey ? { idempotencyKey } : undefined),
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("ส่งอีเมลไม่สำเร็จ: ระบบอีเมลตอบช้าเกินไป")), SEND_TIMEOUT_MS);
    }),
  ]).finally(() => clearTimeout(timer));
  if (error) {
    throw new Error(`ส่งอีเมลไม่สำเร็จ: ${error.message}`);
  }
}
