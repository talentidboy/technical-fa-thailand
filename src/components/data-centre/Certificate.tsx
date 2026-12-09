"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import dataCentreLogo from "@/assets/sections/knowledge-centre-logo.png";
import { store } from "@/lib/data-centre/catalog";
import { useLocal, writeLocal } from "./local";
import s from "./dkc.module.css";

// เกียรติบัตรผ่านแบบทดสอบ: พิมพ์ชื่อแล้วเห็นภาพทันที ดาวน์โหลดเป็น PNG (วาดบน canvas ในเครื่อง ไม่ส่งชื่อไปที่ใด)
// ตัวอักษรใช้ฟอนต์เดียวกับหน้าเว็บ (อ่านชื่อฟอนต์จากตัวแปร CSS ที่ <html>) — ชื่อหัวข้อภาษาอังกฤษใช้ฟอนต์สมาคมฯ ตัวใหญ่

const W = 1600;
const H = 1130;
const MINT = "#00e7c4";
const INK = "#2d302f";

function fontVar(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

let logoPromise: Promise<HTMLImageElement | null> | null = null;
function loadLogo() {
  logoPromise ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataCentreLogo.src;
  });
  return logoPromise;
}

async function drawCertificate(canvas: HTMLCanvasElement, o: { name: string; topic: string; area: string; score: number; total: number }) {
  const thai = fontVar("--font-anuphan", "sans-serif");
  const fat = `${fontVar("--font-fat", "sans-serif")}, ${thai}`;
  try {
    await Promise.all([document.fonts.load(`700 80px ${thai}`), document.fonts.load(`400 30px ${thai}`), document.fonts.load(`700 60px ${fat}`)]);
  } catch {
    // ใช้ฟอนต์สำรองไปก่อน
  }
  const logo = await loadLogo();
  const c = canvas.getContext("2d");
  if (!c) return;

  c.fillStyle = "#fff";
  c.fillRect(0, 0, W, H);
  // กรอบเทาถ่าน + แถบมิ้นต์ด้านซ้าย
  c.fillStyle = INK;
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#fff";
  c.fillRect(26, 26, W - 52, H - 52);
  c.fillStyle = MINT;
  c.fillRect(26, 26, 26, H - 52);

  // มุมสนาม (เส้นมิ้นต์) มุมล่างขวา
  c.strokeStyle = MINT;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(W - 26, H - 26, 170, Math.PI, Math.PI * 1.5);
  c.stroke();
  c.beginPath();
  c.arc(W - 26, H - 26, 300, Math.PI, Math.PI * 1.5);
  c.globalAlpha = 0.35;
  c.stroke();
  c.globalAlpha = 1;

  // หัว: โลโก้ + ชื่อศูนย์
  let x = 130;
  if (logo) {
    const h = 172;
    const w = (logo.width / logo.height) * h;
    c.drawImage(logo, x, 72, w, h);
    x += w + 32;
  }
  c.textAlign = "left";
  c.fillStyle = INK;
  c.font = `700 46px ${fat}`;
  c.fillText("DATA KNOWLEDGE CENTER", x, 160);
  c.font = `400 26px ${thai}`;
  c.fillStyle = "#5b605e";
  c.fillText("ศูนย์ข้อมูลและบทความด้านเทคนิค · ฝ่ายเทคนิค สมาคมกีฬาฟุตบอลแห่งประเทศไทย", x, 204);

  c.fillStyle = MINT;
  c.fillRect(130, 268, W - 260, 8);

  c.textAlign = "center";
  const cx = W / 2 + 13;
  c.fillStyle = INK;
  c.font = `700 92px ${thai}`;
  c.fillText("เกียรติบัตร", cx, 410);
  c.font = `400 34px ${thai}`;
  c.fillStyle = "#4a4f4d";
  c.fillText("ขอมอบให้ไว้เพื่อแสดงว่า", cx, 486);

  // ชื่อ + ปากกามิ้นต์ขีดใต้
  const name = o.name.trim() || "ชื่อ-นามสกุล";
  let size = 92;
  c.font = `700 ${size}px ${thai}`;
  while (c.measureText(name).width > W - 360 && size > 48) {
    size -= 4;
    c.font = `700 ${size}px ${thai}`;
  }
  const nw = Math.min(W - 300, c.measureText(name).width + 60);
  c.fillStyle = MINT;
  c.fillRect(cx - nw / 2, 598, nw, 30);
  c.fillStyle = o.name.trim() ? INK : "#b5bab8";
  c.fillText(name, cx, 612);

  c.fillStyle = "#4a4f4d";
  c.font = `400 34px ${thai}`;
  c.fillText("ผ่านแบบทดสอบหัวข้อ", cx, 712);
  c.fillStyle = INK;
  c.font = `700 64px ${fat}`;
  c.fillText(o.topic.toUpperCase(), cx, 796);
  c.font = `400 30px ${thai}`;
  c.fillStyle = "#5b605e";
  c.fillText(`หมวด ${o.area}  ·  คะแนน ${o.score}/${o.total}`, cx, 856);

  c.textAlign = "left";
  c.fillStyle = INK;
  c.font = `400 28px ${thai}`;
  c.fillText(new Date().toLocaleDateString("th-TH", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Bangkok" }), 130, H - 110);
  c.fillStyle = "#5b605e";
  c.font = `400 22px ${thai}`;
  c.fillText("วันที่ออกเกียรติบัตร", 130, H - 150);
}

export function Certificate({ slug, topic, area, score, total }: { slug: string; topic: string; area: string; score: number; total: number }) {
  const saved = useLocal(store.name);
  const [typed, setTyped] = useState<string | null>(null);
  const name = typed ?? saved ?? "";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const t = setTimeout(() => void drawCertificate(canvas, { name, topic, area, score, total }), 60);
    return () => clearTimeout(t);
  }, [name, topic, area, score, total]);

  async function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!name.trim()) {
      inputRef.current?.focus();
      return;
    }
    await drawCertificate(canvas, { name, topic, area, score, total });
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `certificate-${slug}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  return (
    <section className={`${s.reveal} mt-10 rounded-[1.5rem] border-2 border-dkc-ink p-5 sm:p-8`} aria-labelledby="cert-title">
      <h3 id="cert-title" className="scroll-mt-24 text-2xl font-bold text-dkc-ink">
        เกียรติบัตรของคุณ
      </h3>
      <p className="mt-1 text-sm text-dkc-ink/65">พิมพ์ชื่อ-นามสกุลที่ต้องการให้ปรากฏบนเกียรติบัตร แล้วกดดาวน์โหลด</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="cert-name">
          ชื่อ-นามสกุล
        </label>
        <input
          ref={inputRef}
          id="cert-name"
          type="text"
          value={name}
          maxLength={80}
          placeholder="ชื่อ-นามสกุล"
          autoComplete="name"
          onChange={(e) => {
            setTyped(e.target.value);
            writeLocal(store.name, e.target.value);
          }}
          className="h-12 min-w-0 flex-1 rounded-xl border-2 border-dkc-ink/20 bg-white px-4 text-base text-dkc-ink outline-none transition-colors focus:border-dkc-ink"
        />
        <button type="button" onClick={download} className={`${s.cta} inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-dkc-ink px-6 font-semibold text-white`}>
          <Download className="h-4 w-4" />
          ดาวน์โหลด (PNG)
        </button>
      </div>
      <canvas ref={canvasRef} width={W} height={H} className="mt-6 block h-auto w-full rounded-lg border border-dkc-ink/10" aria-label={`ตัวอย่างเกียรติบัตรหัวข้อ ${topic}`} />
    </section>
  );
}
