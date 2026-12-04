import { Sriracha } from "next/font/google";

// ศูนย์ข้อมูลและบทความ: เนื้อความใช้ตัวเดียวกับทั้งเว็บ · ลายมือปากกาไวท์บอร์ดเฉพาะโน้ตบนกระดานแทคติก
export { body as trainingFont } from "./site";
export const markerFont = Sriracha({ subsets: ["thai", "latin"], weight: "400", display: "swap" });
