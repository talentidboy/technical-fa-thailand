"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { btn } from "./ui";

// ข้อความแจ้งผล (มุมล่างจอ) และหน้าต่างถามยืนยัน ของหลังบ้านเว็บ FA Thailand — ใช้ผ่าน useFeedback()
// notify("บันทึกแล้ว") · notify("…", "error") · await confirm({ title, body, action }) → true/false

type Ask = { title: string; body?: string; action: string; danger?: boolean };
type Ctx = { notify: (text: string, tone?: "ok" | "error") => void; confirm: (a: Ask) => Promise<boolean> };
const FeedbackCtx = createContext<Ctx | null>(null);

export function useFeedback() {
  const c = useContext(FeedbackCtx);
  if (!c) throw new Error("useFeedback ต้องอยู่ใน FeedbackProvider");
  return c;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: number; text: string; tone: "ok" | "error" } | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const answer = useRef<((ok: boolean) => void) | null>(null);

  const notify = useCallback<Ctx["notify"]>((text, tone = "ok") => setToast({ id: Date.now(), text, tone }), []);
  const confirm = useCallback<Ctx["confirm"]>(
    (a) =>
      new Promise((resolve) => {
        answer.current?.(false);
        answer.current = resolve;
        setAsk(a);
      }),
    [],
  );
  const done = (ok: boolean) => {
    answer.current?.(ok);
    answer.current = null;
    setAsk(null);
  };

  // ข้อผิดพลาดค้างไว้นานกว่า ให้อ่านทัน
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.tone === "ok" ? 3500 : 8000);
    return () => clearTimeout(t);
  }, [toast]);

  const value = useMemo(() => ({ notify, confirm }), [notify, confirm]);

  return (
    <FeedbackCtx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-60 flex justify-center px-4">
        {toast && (
          <div
            key={toast.id}
            role={toast.tone === "ok" ? "status" : "alert"}
            className={`pointer-events-auto flex max-w-lg items-center gap-3 rounded-xl py-2 pl-4 pr-2 text-[15px] font-medium text-white shadow-lg ${toast.tone === "ok" ? "bg-adm-ink" : "bg-red-700"}`}
          >
            {toast.tone === "ok" ? <CheckCircle2 className="h-5 w-5 flex-none text-emerald-400" /> : <AlertCircle className="h-5 w-5 flex-none" />}
            <span className="py-1">{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="ปิดข้อความ" className="flex h-9 w-9 flex-none items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      {ask && (
        <Dialog label={ask.title} onClose={() => done(false)} className="m-auto w-[min(27rem,calc(100vw-2rem))] rounded-2xl">
          <div className="p-6">
            <h2 className="normal-case text-lg font-semibold leading-snug text-adm-ink">{ask.title}</h2>
            {ask.body && <p className="mt-2 text-[15px] leading-relaxed text-adm-soft">{ask.body}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => done(false)} className={btn.ghost}>
                ยกเลิก
              </button>
              <button type="button" onClick={() => done(true)} className={ask.danger ? btn.dangerSolid : btn.primary}>
                {ask.action}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </FeedbackCtx.Provider>
  );
}

// หน้าต่างซ้อนหน้า: <dialog> ของเบราว์เซอร์ (โฟกัสอยู่ในหน้าต่าง · Esc ปิด · กดพื้นหลังปิด) — แสดงตลอดที่ยังอยู่ในหน้า
export function Dialog({ label, onClose, className, children }: { label: string; onClose: () => void; className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        // ช่องเลือกไฟล์ข้างในก็ส่ง cancel ขึ้นมาเมื่อผู้ใช้ไม่เลือกไฟล์ — ไม่นับเป็นการปิดหน้าต่าง
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      // เบราว์เซอร์ปิดหน้าต่างเองได้เมื่อกด Esc ซ้ำ
      onClose={(e) => e.target === e.currentTarget && !e.currentTarget.open && onClose()}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className={`bg-white text-adm-ink shadow-2xl backdrop:bg-[#101d30]/45 ${className}`}
    >
      {children}
    </dialog>
  );
}

// งานที่ยังไม่บันทึก: ปิดแท็บ/กดลิงก์ไปหน้าอื่นจะถามก่อน · Ctrl+S (⌘S) = บันทึก
export function useUnsaved(dirty: boolean, save: () => void) {
  const router = useRouter();
  const { confirm } = useFeedback();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      if (dirty) save();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, save]);
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || a.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      const to = a.pathname + a.search + a.hash;
      confirm({ title: "ออกโดยไม่บันทึก?", body: "สิ่งที่แก้ไว้ในหน้านี้จะหายไป", action: "ออกโดยไม่บันทึก", danger: true }).then((ok) => ok && router.push(to));
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, confirm, router]);
}
