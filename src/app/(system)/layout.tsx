import { SystemFrame } from "@/components/admin/SystemFrame";

// หมวดผู้ดูแลระบบ: /audit · /errors · /dashboard/web-vitals (+ /users ใช้โครงเดียวกัน)
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SystemFrame>
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-8 lg:pt-10">{children}</div>
    </SystemFrame>
  );
}
