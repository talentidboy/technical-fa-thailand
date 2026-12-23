"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, ImageUp, PenLine } from "lucide-react";

const INK = "#14213d";

// ตัดขอบว่าง (โปร่งใส) รอบลายเซ็น แล้วย่อไม่ให้กว้างเกิน 900px → PNG data URL · ไม่มีเส้นเลย = null
function exportTrimmed(src: HTMLCanvasElement): string | null {
  const ctx = src.getContext("2d")!;
  const { width, height } = src;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const pad = 6;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const k = Math.min(1, 900 / w);
  const out = document.createElement("canvas");
  out.width = Math.round(w * k);
  out.height = Math.round(h * k);
  out.getContext("2d")!.drawImage(src, minX, minY, w, h, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

// พื้นขาว/เทาอ่อนของรูปที่อัปโหลด (สแกน/ถ่ายรูปกระดาษ) → โปร่งใส เหลือแต่เส้นหมึก
function knockOutPaper(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (lum > 200) d[i + 3] = 0;
    else if (lum > 150) d[i + 3] = Math.round(d[i + 3] * ((200 - lum) / 50));
  }
  ctx.putImageData(img, 0, 0);
}

// ช่องลงลายเซ็น: เซ็นด้วยนิ้ว/เมาส์/ปากกาบนจอ หรืออัปโหลดรูปลายเซ็น (ระบบลบพื้นกระดาษและตัดขอบให้)
// ผลลัพธ์อยู่ใน <input type="hidden" name={name}> เป็น PNG data URL (ว่าง = ยังไม่ได้เซ็น)
export function SignaturePad({
  name = "imageData",
  allowUpload = true,
  onModeChange,
}: {
  name?: string;
  allowUpload?: boolean;
  onModeChange?: (mode: "draw" | "upload") => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [mode, setMode] = useState<"draw" | "upload">("draw");
  const [value, setValue] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ขนาดจริงของ canvas ตามความกว้างบนจอ × ความละเอียดจอ (เส้นคมบนมือถือ)
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || mode !== "draw") return;
    const fit = () => {
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const ctx = c.getContext("2d")!;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6 * dpr;
    };
    fit();
    // ความกว้างเปลี่ยน (หมุนจอ) = canvas ถูกล้าง → ล้างค่าที่เซ็นไว้ด้วย ให้เซ็นใหม่
    // (มือถือยิง resize ตอนแถบที่อยู่เว็บหด/ขยาย ซึ่งความกว้างไม่เปลี่ยน — ต้องไม่ล้างลายเซ็น)
    let width = c.getBoundingClientRect().width;
    const onResize = () => {
      const w = c.getBoundingClientRect().width;
      if (Math.abs(w - width) < 1) return;
      width = w;
      fit();
      setValue("");
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mode]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };

  const clear = () => {
    const c = canvasRef.current;
    if (c) c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setValue("");
    setPreview(null);
    setError(null);
  };

  const onFile = (file: File | undefined) => {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("กรุณาเลือกไฟล์รูปภาพ");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      // PNG ที่โปร่งใสอยู่แล้วไม่ต้องลบพื้น
      if (file.type !== "image/png") knockOutPaper(c);
      const out = exportTrimmed(c);
      URL.revokeObjectURL(url);
      if (!out) return setError("ไม่พบลายเซ็นในรูป — ลองรูปที่หมึกเข้มและพื้นขาว");
      setValue(out);
      setPreview(out);
    };
    img.onerror = () => setError("เปิดรูปไม่ได้");
    img.src = url;
  };

  const tab = (m: "draw" | "upload", label: string, Icon: typeof PenLine) => (
    <button
      type="button"
      onClick={() => {
        setMode(m);
        onModeChange?.(m);
        setValue("");
        setPreview(null);
        setError(null);
      }}
      aria-pressed={mode === m}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${mode === m ? "bg-adm-blue text-white" : "text-slate-600 hover:bg-slate-100"}`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={value} />
      {allowUpload && (
        <div className="flex gap-1">
          {tab("draw", "เซ็นบนจอ", PenLine)}
          {tab("upload", "อัปโหลดรูปลายเซ็น", ImageUp)}
        </div>
      )}

      {mode === "draw" ? (
        <div>
          <div className="relative rounded-lg border border-slate-300 bg-white">
            <canvas
              ref={canvasRef}
              aria-label="ช่องเซ็นชื่อ"
              className="block aspect-[3/1] w-full touch-none cursor-crosshair"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drawing.current = true;
                last.current = point(e);
                const ctx = canvasRef.current!.getContext("2d")!;
                ctx.beginPath();
                ctx.arc(last.current.x, last.current.y, ctx.lineWidth / 2, 0, Math.PI * 2);
                ctx.fillStyle = INK;
                ctx.fill();
              }}
              onPointerMove={(e) => {
                if (!drawing.current || !last.current) return;
                const p = point(e);
                const ctx = canvasRef.current!.getContext("2d")!;
                const mid = { x: (last.current.x + p.x) / 2, y: (last.current.y + p.y) / 2 };
                ctx.beginPath();
                ctx.moveTo(last.current.x, last.current.y);
                ctx.quadraticCurveTo(last.current.x, last.current.y, mid.x, mid.y);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
                last.current = p;
              }}
              onPointerUp={() => {
                drawing.current = false;
                last.current = null;
                setValue(exportTrimmed(canvasRef.current!) ?? "");
              }}
              onPointerCancel={() => {
                drawing.current = false;
                last.current = null;
              }}
            />
            {/* เส้นบรรทัดสำหรับเซ็น */}
            <span aria-hidden className="pointer-events-none absolute inset-x-8 bottom-[28%] border-b border-dashed border-slate-300" />
          </div>
          <div className="mt-2 flex items-center justify-between text-[13px] text-slate-500">
            <span>เซ็นด้วยนิ้ว ปากกา หรือเมาส์ในกรอบ</span>
            <button type="button" onClick={clear} className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900">
              <Eraser className="h-3.5 w-3.5" />
              ล้าง
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => onFile(e.target.files?.[0])}
            className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700"
          />
          <p className="text-[13px] text-slate-500">รูปถ่าย/สแกนลายเซ็นบนกระดาษขาว — ระบบลบพื้นกระดาษและตัดขอบให้อัตโนมัติ</p>
          {preview && (
            <div className="flex h-28 items-center justify-center rounded-lg border border-slate-200 bg-[repeating-conic-gradient(#f1f5f9_0%_25%,#fff_0%_50%)] bg-[length:16px_16px] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="ตัวอย่างลายเซ็น" className="max-h-full max-w-full object-contain" />
            </div>
          )}
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
