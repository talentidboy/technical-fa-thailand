"use client";

import { useSyncExternalStore } from "react";

// ความคืบหน้าของผู้เรียนเก็บใน localStorage ของเบราว์เซอร์ (ไม่มีบัญชีผู้เรียน)
// useLocal อ่านค่าแบบ external store: ฝั่งเซิร์ฟเวอร์และตอน hydrate ได้ null ก่อน แล้วอัปเดตเองเมื่อเขียนค่าใหม่หรือแท็บอื่นเปลี่ยน
// เบราว์เซอร์ปิด localStorage (โหมดส่วนตัวบางแบบ) → อ่านได้ null เขียนไม่ได้ หน้ายังใช้งานได้แค่จำไม่ได้

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeLocal(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // จำไม่ได้ก็ไม่เป็นไร
  }
  listeners.forEach((l) => l());
}

export function useLocal(key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => readLocal(key),
    () => null,
  );
}

/** อ่านหลาย key พร้อมกัน (สแนปช็อตเป็นข้อความเดียว จึงเทียบค่าได้คงที่) */
export function useLocalMany(keys: string[]): (string | null)[] {
  const joined = useSyncExternalStore(
    subscribe,
    () => JSON.stringify(keys.map(readLocal)),
    () => "",
  );
  if (!joined) return keys.map(() => null);
  return JSON.parse(joined) as (string | null)[];
}

/** แปลงค่าที่เก็บเป็นรายการข้อความ (เช่นรหัสคลิปที่ดูจบแล้ว) */
export function parseList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
