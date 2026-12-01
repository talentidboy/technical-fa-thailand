"use client";

import { usePathname } from "next/navigation";

// แสดงส่วนของแถบบนหลังบ้านเฉพาะบางหน้า — กันของซ้ำกับเครื่องมือของหน้านั้นเอง
// only: แสดงเฉพาะหน้าเหล่านี้ · except: ซ่อนในหน้าเหล่านี้ (เทียบ path ตรงตัว)
export function PathGate({ only, except, children }: { only?: string[]; except?: string[]; children: React.ReactNode }) {
  const pathname = usePathname();
  if (only && !only.includes(pathname)) return null;
  if (except?.includes(pathname)) return null;
  return <>{children}</>;
}
