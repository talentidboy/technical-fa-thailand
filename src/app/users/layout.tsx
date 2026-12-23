import { SystemFrame } from "@/components/admin/SystemFrame";

// ผู้ใช้งานระบบ — อยู่ในหมวดผู้ดูแลระบบ (เมนูชุดเดียวกับ src/app/(system))
export default function Layout({ children }: { children: React.ReactNode }) {
  return <SystemFrame>{children}</SystemFrame>;
}
