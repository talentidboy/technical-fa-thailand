// กลุ่มผู้ใช้ที่ตั้งรหัสผ่านใหม่เองได้จากหน้าสาธารณะ (เจ้าหน้าที่ฝ่ายเทคนิคอยู่ใต้ลิงก์ลับของตัวเอง)
export const PUBLIC_AUDIENCES = {
  coach: { title: "บัญชีผู้ฝึกสอน", login: "/coach-center/login", username: true },
  academy: { title: "บัญชีอคาเดมี", login: "/academies/login", username: false },
  instructor: { title: "บัญชีวิทยากร", login: "/instructor/login", username: false },
  scout: { title: "บัญชีสเกาต์ Talent ID", login: "/talent-id/scout/login", username: false },
  fa: { title: "ระบบจัดการเว็บ FA Thailand", login: "/fa-admin/login", username: false },
} as const;
