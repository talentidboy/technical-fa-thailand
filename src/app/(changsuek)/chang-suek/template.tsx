import fx from "@/components/changsuek/cs.module.css";

// เปลี่ยนหน้าภายในช้างศึก: แถบเฉียง กรมท่า-ทอง-แดง กวาดผ่านเร็วๆ ครั้งเดียว + เนื้อหาเลื่อนขึ้น (template สร้างใหม่ทุกครั้งที่เปลี่ยนหน้า)
// ม่านไม่บังการคลิก (pointer-events-none) และปิดเมื่อผู้ใช้ตั้งค่าลดการเคลื่อนไหว
// เรียงจากล่างขึ้นบน: แผ่นบนสุด (กรมท่า) ออกก่อน จึงเห็นแถบทองและแดงตามหลัง
const STRIPES = [
  { color: "bg-[#D21F3C]", delay: "140ms" },
  { color: "bg-[#CDBB7E]", delay: "70ms" },
  { color: "bg-[#0F2440]", delay: "0ms" },
];

export default function ChangsuekTemplate({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
        {STRIPES.map((s) => (
          <span key={s.color} className={`${fx.stripe} absolute -inset-y-4 -left-[20%] w-[140%] ${s.color}`} style={{ animationDelay: s.delay }} />
        ))}
      </div>
      <div className={fx.pageIn}>{children}</div>
    </>
  );
}
