"use client";

import { useReportWebVitals } from "next/web-vitals";
import { VITAL_METRICS, vitalPath, type VitalSample } from "@/lib/web-vitals";

// วัดความเร็วจากผู้ใช้จริง (LCP / INP / CLS + FCP / TTFB) แล้วส่งครั้งเดียวตอนออกจากหน้า/สลับแท็บ (sendBeacon)
// ไม่ส่งข้อมูลส่วนตัว: ไม่มี IP / user agent / ผู้ใช้ / query string — มีแค่รูปแบบหน้า ค่า และ mobile/desktop (จากขนาดจอ)
const queue: VitalSample[] = [];
let listening = false;

function flush() {
  if (!queue.length) return;
  const body = JSON.stringify(queue.splice(0, 20));
  if (!navigator.sendBeacon?.("/api/web-vitals", new Blob([body], { type: "application/json" }))) {
    void fetch("/api/web-vitals", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  }
}

function report(metric: { name: string; value: number; rating: string; navigationURL?: string }) {
  if (!(VITAL_METRICS as readonly string[]).includes(metric.name)) return;
  let path = window.location.pathname;
  try {
    if (metric.navigationURL) path = new URL(metric.navigationURL, window.location.href).pathname;
  } catch {
    /* ใช้หน้าปัจจุบัน */
  }
  queue.push({
    path: vitalPath(path),
    metric: metric.name as VitalSample["metric"],
    value: metric.value,
    rating: metric.rating as VitalSample["rating"],
    device: window.matchMedia("(max-width: 767px), (pointer: coarse)").matches ? "mobile" : "desktop",
  });
  if (!listening) {
    listening = true;
    addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
    addEventListener("pagehide", flush);
  }
  if (queue.length >= 20) flush();
}

export function WebVitals() {
  useReportWebVitals(report);
  return null;
}
