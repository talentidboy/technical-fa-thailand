import { permanentRedirect } from "next/navigation";

// หลักสูตรรวมอยู่ในหน้าศูนย์อบรมผู้ฝึกสอนแล้ว (เดิมแยกสองหน้า ข้อมูลซ้ำกันไปมา) — เก็บที่อยู่เดิมไว้ให้ลิงก์/บุ๊กมาร์กเก่าใช้ต่อได้
// ไม่ใส่ # ปลายทาง: เบราว์เซอร์คง # เดิมไว้ให้ (เช่น /courses#level-B → /coach-center#level-B เปิดระดับ B ให้เลย)
export default function CoursesPage() {
  permanentRedirect("/coach-center");
}
