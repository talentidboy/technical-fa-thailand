"use client";

import { useCallback, useState } from "react";

// โหลดรายการค้นหาเมื่อจะใช้ (เปิดช่องค้นหา / ชี้ที่ปุ่มค้นหา) ครั้งเดียวต่อการเปิดเว็บ — ไม่ฝังมากับทุกหน้า
const loaded = new Map<string, Promise<unknown>>();

export function useSearchIndex<T>(url: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const load = useCallback(() => {
    let p = loaded.get(url);
    if (!p) {
      p = fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
      loaded.set(url, p);
      p.catch(() => loaded.delete(url)); // โหลดไม่สำเร็จ → เปิดครั้งหน้าลองใหม่
    }
    p.then(
      (list) => setItems(list as T[]),
      () => {},
    );
  }, [url]);
  return { items, load };
}
