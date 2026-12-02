"use client";

// ฟอร์มตัวกรองแบบ GET: เลือกตัวเลือกแล้วกรองทันที ไม่ต้องกดปุ่ม — ช่องค้นหาข้อความยังกด Enter หรือปุ่มเหมือนเดิม
export function AutoSubmitForm({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <form
      className={className}
      onChange={(e) => {
        if (e.target instanceof HTMLSelectElement) e.currentTarget.requestSubmit();
      }}
    >
      {children}
    </form>
  );
}
