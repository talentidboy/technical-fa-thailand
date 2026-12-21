import fx from "@/components/changsuek/cs.module.css";

// เปลี่ยนหน้าภายในช้างศึก: ม่านแดงกวาดผ่านบางๆ ครั้งเดียว + เนื้อหาเลื่อนขึ้น (template สร้างใหม่ทุกครั้งที่เปลี่ยนหน้า)
// ม่านไม่บังการคลิก (pointer-events-none) และปิดเมื่อผู้ใช้ตั้งค่าลดการเคลื่อนไหว
export default function ChangsuekTemplate({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden className={`${fx.wipe} pointer-events-none fixed inset-0 z-[55] bg-linear-to-r from-[#D21F3C] via-[#B5172F] to-[#050E1A]`} />
      <div className={fx.pageIn}>{children}</div>
    </>
  );
}
