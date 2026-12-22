"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { MapAcademy } from "./ThailandMap";

// แผนที่ประเทศไทยแบบโหลดทีหลัง: เดิมเส้นจังหวัดทั้งหมด (~236KB) ฝังใน HTML + ข้อมูลแผนที่ 59KB อยู่ใน JavaScript ก้อนแรก
// ตอนนี้วาดกรอบว่างขนาดเท่าแผนที่จริงไว้ก่อน (หน้าไม่กระโดด) แล้วโหลดแผนที่เมื่อเลื่อนเข้าใกล้ (ห่าง ~600px)
// สัดส่วนกรอบ = viewBox ของแผนที่ (กว้าง 400+18×2 · สูง 733+58+52)
const BOX = "relative mx-auto w-full max-w-md lg:max-w-[min(30rem,calc((100svh-9rem)*0.56))]";

function Placeholder() {
  return (
    <div className={BOX} aria-busy="true">
      <div className="aspect-[436/843] w-full rounded-2xl bg-[#eef4fa]" />
      <span className="sr-only">กำลังโหลดแผนที่…</span>
    </div>
  );
}

const ThailandMap = dynamic(() => import("./ThailandMap").then((m) => m.ThailandMap), { ssr: false, loading: Placeholder });

export function ThailandMapLazy({ academies }: { academies: MapAcademy[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    // เบราว์เซอร์ทุกตัวที่รองรับมี IntersectionObserver — แจ้งผลผ่าน callback (ไม่ตั้งค่าตรงใน effect)
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  return <div ref={ref}>{near ? <ThailandMap academies={academies} /> : <Placeholder />}</div>;
}
