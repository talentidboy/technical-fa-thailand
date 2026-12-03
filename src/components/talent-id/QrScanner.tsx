"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Camera, CameraOff, CheckCircle2, Search, XCircle } from "lucide-react";
import jsQR from "jsqr";
import { talentFont } from "@/components/typefaces/talent";
import { checkIn, type CheckInResult } from "@/app/talent-id/manage/actions";
import { posLabel } from "@/lib/talent-id/constants";

// ลงทะเบียนหน้างาน: เปิดกล้องสแกน QR ประจำตัวนักกีฬา (BarcodeDetector · iPhone ใช้ jsQR แทน) หรือพิมพ์ Player ID / เลข 3 หลัก
// สแกนแล้วแสดงข้อมูลให้เจ้าหน้าที่ตรวจตัวจริงก่อน → กดยืนยันการมาถึง
type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

export function QrScanner({ eventId }: { eventId: number }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const looping = useRef(false);
  const [camOn, setCamOn] = useState(false);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<CheckInResult | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const [camError, setCamError] = useState<string | null>(null);

  const lookup = (value: string) =>
    start(async () => {
      setDone(false);
      setRes(await checkIn(eventId, value, false));
    });
  const confirm = () =>
    start(async () => {
      if (!res?.ok) return;
      const r = await checkIn(eventId, res.code, true);
      setRes(r);
      setDone(true);
      setQ("");
      router.refresh();
    });

  const stop = () => {
    looping.current = false;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCamOn(false);
  };
  useEffect(() => stop, []);

  const startCam = async () => {
    setCamError(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      stream.current = s;
      setCamOn(true);
      const v = video.current!;
      v.srcObject = s;
      await v.play();
      const Native = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
      const detector = Native ? new Native({ formats: ["qr_code"] }) : null;
      canvas.current ??= document.createElement("canvas");
      looping.current = true;
      const tick = async () => {
        if (!looping.current) return;
        let value: string | null = null;
        try {
          if (detector) value = (await detector.detect(v))[0]?.rawValue ?? null;
          else if (v.videoWidth) {
            const c = canvas.current!;
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext("2d", { willReadFrequently: true })!;
            ctx.drawImage(v, 0, 0);
            value = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data ?? null;
          }
        } catch {
          /* เฟรมนี้อ่านไม่ได้ — ลองเฟรมถัดไป */
        }
        if (value) {
          stop();
          setQ(value);
          lookup(value);
          return;
        }
        setTimeout(() => requestAnimationFrame(tick), 120);
      };
      tick();
    } catch (e) {
      setCamError(e instanceof Error ? e.message : "เปิดกล้องไม่ได้");
      stop();
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div className="rounded-2xl border border-[#343a3e] bg-[#171a1c] p-5">
        <h3 className="font-bold">สแกน QR Code</h3>
        <div className="relative mt-3 grid aspect-video place-items-center overflow-hidden rounded-xl border border-[#454b50] bg-[#080a0b]">
          <video ref={video} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${camOn ? "" : "hidden"}`} />
          {camOn ? (
            <span aria-hidden className="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-[#f2c62e]/80 shadow-[0_0_0_9999px_rgb(0_0_0/0.35)]" />
          ) : (
            <div className="p-6 text-center">
              <p className={`${talentFont.className} text-lg font-bold text-[#f2c62e]`}>▦ SCAN PLAYER QR</p>
              <p className="mt-1 text-sm text-[#9aa2a7]">เปิดกล้องแล้วสแกน QR จากหน้าโปรไฟล์ของนักกีฬา</p>
            </div>
          )}
        </div>
        {camError && <p className="mt-2 text-xs text-[#ffaaaa]">เปิดกล้องไม่ได้: {camError} — ใช้ช่องค้นหาแทน</p>}
        <div className="mt-3 flex gap-2">
          {camOn ? (
            <button type="button" onClick={stop} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#42494e] bg-[#292f33] px-4 text-sm font-semibold">
              <CameraOff className="h-4 w-4" /> ปิดกล้อง
            </button>
          ) : (
            <button type="button" onClick={startCam} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#f2c62e] px-4 text-sm font-bold text-[#171717]">
              <Camera className="h-4 w-4" /> เปิดกล้อง
            </button>
          )}
        </div>
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            lookup(q);
          }}
        >
          <label className="mb-1.5 block text-xs text-[#9aa2a7]">หรือพิมพ์ Player ID / เลข 3 หลัก</label>
          <div className="flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="TID-00001 หรือ 307" className="w-full rounded-lg border border-[#3c4449] bg-[#101314] px-3 py-2.5 text-sm outline-none focus:border-[#f2c62e]" />
            <button type="submit" className="inline-flex min-h-10 flex-none items-center gap-1.5 rounded-xl bg-[#f2c62e] px-4 text-sm font-bold text-[#171717]">
              <Search className="h-4 w-4" /> ค้นหา
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-[#343a3e] bg-[#171a1c] p-5" aria-live="polite">
        <h3 className="font-bold">ยืนยันตัวนักกีฬา</h3>
        {!res ? (
          <p className="mt-6 text-center text-sm text-[#9aa2a7]">{pending ? "กำลังค้นหา…" : "ยังไม่มีข้อมูลนักกีฬา"}</p>
        ) : !res.ok ? (
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#422629] p-4 text-sm text-[#ffaaaa]">
            <XCircle className="h-5 w-5 flex-none" /> {res.error}
          </p>
        ) : (
          <div className="mt-4 rounded-xl border border-[#30363a] bg-[#202427] p-4">
            <div className="flex items-center gap-4">
              <span className="relative grid h-20 w-16 flex-none place-items-center overflow-hidden rounded-lg bg-linear-to-br from-[#f2c62e] to-[#795d0b] text-2xl font-black text-[#171717]">
                {res.photoUrl ? <Image src={res.photoUrl} alt="" fill sizes="64px" className="object-cover" /> : res.name.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{res.name}</p>
                <p className="text-xs text-[#9aa2a7]">
                  {res.code} · เกิด {res.birthYear ? res.birthYear + 543 : "—"} · {res.club ?? "—"}
                </p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                ["เลข 3 หลัก", res.bib ?? "—"],
                ["ทีม · เบอร์", res.team ? `${res.team} · ${res.shirtNo ?? "—"}` : "—"],
                ["ตำแหน่ง", posLabel(res.position)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-[#171a1c] p-2.5">
                  <dt className="text-[10px] text-[#9aa2a7]">{k}</dt>
                  <dd className={`${talentFont.className} mt-0.5 text-lg font-bold text-[#f2c62e]`}>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[11px] text-[#9aa2a7]">ตรวจรูปถ่ายหรือบัตรจริงก่อนกดยืนยัน</p>
            {res.already || done ? (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#1c382b] p-3 text-sm font-semibold text-[#67d39b]">
                <CheckCircle2 className="h-5 w-5" /> {done && !res.already ? "บันทึกการมาถึงแล้ว" : "ลงทะเบียนแล้วก่อนหน้านี้"}
              </p>
            ) : (
              <button type="button" disabled={pending} onClick={confirm} className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#f2c62e] text-sm font-bold text-[#171717] disabled:opacity-50">
                <CheckCircle2 className="h-5 w-5" /> ยืนยันว่ามาถึง
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
