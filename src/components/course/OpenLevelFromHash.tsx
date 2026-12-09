"use client";

import { useEffect } from "react";

// ลิงก์ /coach-center#level-B (เช่นจากหน้าของฉัน) → เปิดแถบรายละเอียดระดับนั้นให้เลย
// แถบแต่ละระดับเป็น <details id="level-X"> ธรรมดา เบราว์เซอร์เลื่อนไปที่ id เอง ตัวนี้แค่สั่งเปิด
export function OpenLevelFromHash() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id.startsWith("level-")) return;
      const el = document.getElementById(id);
      if (el instanceof HTMLDetailsElement) {
        el.open = true;
        el.scrollIntoView({ block: "start" });
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
