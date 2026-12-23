import nodemailer from "nodemailer";
import { Resend } from "resend";

// ส่งอีเมลได้ 2 ทาง (ตั้งใน Environment Variables ของ Vercel แล้ว Redeploy)
// 1) Gmail — GMAIL_USER + GMAIL_APP_PASSWORD (App Password 16 ตัว ไม่ใช่รหัสผ่านปกติ) ส่งถึงใครก็ได้ ไม่ต้องมีโดเมน · Gmail ทั่วไปส่งได้ราว 500 ฉบับ/วัน
// 2) Resend — RESEND_API_KEY + EMAIL_FROM ต้องเป็นที่อยู่บนโดเมนที่ verify แล้ว ไม่เช่นนั้นส่งถึงได้แค่เจ้าของบัญชี Resend
// ตั้งไว้ทั้งสองทาง = ใช้ Gmail · EMAIL_DISABLED=1 = ปิดการส่งทั้งหมด (ชุดทดสอบตั้งไว้ กันส่งอีเมลจริงไปยังที่อยู่ในข้อมูลทดสอบ)
const SENDER_NAME = "FA Thailand";
const enabled = process.env.EMAIL_DISABLED !== "1";
const gmailUser = process.env.GMAIL_USER?.trim();
const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, ""); // Google แสดงรหัสเป็นกลุ่มละ 4 ตัว คัดลอกมาแล้วมีช่องว่าง

// รอผู้ให้บริการได้นานสุด 10 วินาที — เกินนี้แจ้ง "ส่งไม่สำเร็จ" แทนค้างทั้งหน้า
const SEND_TIMEOUT_MS = 10_000;

// ชุดทดสอบชี้ไปเซิร์ฟเวอร์อีเมลจำลองในเครื่องได้ (ไม่ทำงานบน Vercel)
const testPort = process.env.VERCEL ? 0 : Number(process.env.GMAIL_TEST_PORT) || 0;
const gmail =
  enabled && gmailUser && gmailPass
    ? nodemailer.createTransport({
        ...(testPort ? { host: "127.0.0.1", port: testPort, secure: false, ignoreTLS: true } : { host: "smtp.gmail.com", port: 465, secure: true }),
        auth: { user: gmailUser, pass: gmailPass },
        connectionTimeout: SEND_TIMEOUT_MS,
        greetingTimeout: SEND_TIMEOUT_MS,
        socketTimeout: SEND_TIMEOUT_MS,
        disableFileAccess: true,
        disableUrlAccess: true,
      })
    : null;
const resend = enabled && !gmail && process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export function isEmailConfigured() {
  return gmail !== null || resend !== null;
}

// ชุดทดสอบเก็บอีเมลลงไฟล์แทนการส่ง — นับว่าส่งได้ เพื่อให้ตรวจเนื้อหาอีเมลแจ้งเตือนได้ (ไม่ทำงานบน Vercel)
export function canSendEmail() {
  return isEmailConfigured() || Boolean(process.env.EMAIL_OUTBOX_DIR && !process.env.VERCEL);
}

type Message = { to: string; subject: string; html: string; idempotencyKey?: string };

async function deliver({ to, subject, html, idempotencyKey }: Message) {
  if (gmail) {
    await gmail.sendMail({ from: { name: SENDER_NAME, address: gmailUser! }, to, subject, html });
    return;
  }
  // idempotencyKey กันฉบับซ้ำเมื่อกดลองใหม่ (มีเฉพาะ Resend)
  const from = process.env.EMAIL_FROM || `${SENDER_NAME} <onboarding@resend.dev>`;
  const { error } = await resend!.emails.send({ from, to, subject, html }, idempotencyKey ? { idempotencyKey } : undefined);
  if (error) throw new Error(error.message);
}

export async function sendEmail(message: Message) {
  // ชุดทดสอบ: เก็บอีเมลเป็นไฟล์แทนการส่งจริง (ไม่ทำงานบน Vercel)
  if (process.env.EMAIL_OUTBOX_DIR && !process.env.VERCEL) {
    const { to, subject, html } = message;
    const { mkdir, writeFile } = await import("node:fs/promises");
    await mkdir(/*turbopackIgnore: true*/ process.env.EMAIL_OUTBOX_DIR, { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ `${process.env.EMAIL_OUTBOX_DIR}/${Date.now()}-${crypto.randomUUID()}.json`, JSON.stringify({ to, subject, html }));
    return;
  }
  if (!isEmailConfigured()) throw new Error("EMAIL_NOT_CONFIGURED");

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      deliver(message),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("ระบบอีเมลตอบช้าเกินไป")), SEND_TIMEOUT_MS);
      }),
    ]);
  } catch (err) {
    const reason = (err as { code?: string }).code === "EAUTH" ? "Gmail ไม่รับ GMAIL_USER / GMAIL_APP_PASSWORD — ต้องใช้ App Password ของบัญชีนั้น" : err instanceof Error ? err.message : String(err);
    throw new Error(`ส่งอีเมลไม่สำเร็จ: ${reason}`);
  } finally {
    clearTimeout(timer);
  }
}
