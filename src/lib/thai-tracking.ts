import { isValidElement, type ReactNode } from "react";

// ภาษาไทยไม่เว้นวรรคระหว่างคำ — ถ้าถ่างระยะตัวอักษร (letter-spacing) แบบหัวข้อเล็กภาษาอังกฤษ คำจะแตกเป็นตัวๆ อ่านยาก
// ใช้กับป้าย/หัวข้อเล็กที่ข้อความมาจากข้อมูล: มีอักษรไทย = ระยะเกือบปกติ · อังกฤษล้วน = ระยะถ่างตามดีไซน์เดิม
const THAI = /[฀-๿]/;

export function hasThai(n: ReactNode): boolean {
  if (typeof n === "string") return THAI.test(n);
  if (Array.isArray(n)) return n.some(hasThai);
  if (isValidElement<{ children?: ReactNode }>(n)) return hasThai(n.props.children);
  return false;
}

/** คลาส tracking ของป้ายเล็ก: ข้อความมีภาษาไทย → tracking-wide · ไม่มี → คลาสถ่างที่ส่งมา (เช่น "tracking-[0.2em]") */
export const thaiTrack = (text: ReactNode, wide: string) => (hasThai(text) ? "tracking-wide" : wide);
