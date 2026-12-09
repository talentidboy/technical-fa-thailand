"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Lock, Pause, Play } from "lucide-react";
import { store, type Course, type Question } from "@/lib/data-centre/catalog";
import { parseList, useLocal, writeLocal } from "./local";
import { QuizBlock } from "./QuizBlock";
import s from "./dkc.module.css";

// หลักสูตรแบบเพลย์ลิสต์ YouTube (เช่น U12 12 Training Games): ต้องดูทุกคลิปจนจบตามลำดับ ข้ามไม่ได้ แล้วจึงปลดล็อกแบบทดสอบ
// คุยกับเครื่องเล่นผ่าน postMessage ของ YouTube IFrame API (enablejsapi=1) ไม่ต้องโหลดสคริปต์ของ YouTube:
// - ส่ง {event:"listening"} แล้ว YouTube ส่ง infoDelivery กลับมาเรื่อยๆ (รายการคลิป คลิปปัจจุบัน เวลา สถานะ)
// - กรอข้ามไปข้างหน้าเกิน 3 วินาที → ดึงกลับจุดที่ดูถึง · เร่งความเร็ว → กลับเป็น 1 เท่า
// - ดูถึง 2 วินาทีสุดท้าย (หรือจบคลิปโดยดูมาเกือบครบ) = ดูจบ · เลือกคลิปที่ยังล็อกอยู่ → กลับไปคลิปแรกที่ยังไม่จบ
// ความคืบหน้าจำไว้ในเบราว์เซอร์ตามรหัสคลิป

const YT = "https://www.youtube.com";

const noopSubscribe = () => () => {};

/** คลิปแรกที่ยังดูไม่จบ (ลำดับก่อนหน้านี้ดูจบหมดแล้ว) — คลิปหลังจากนี้ยังล็อก */
function firstUndone(list: string[], seen: string[], total: number) {
  let i = 0;
  while (i < total && list[i] && seen.includes(list[i])) i++;
  return i;
}

export function CoursePlayer({ course, topic, area, quiz }: { course: Course; topic: string; area: string; quiz: Question[] }) {
  const total = course.lessons.length;
  const watchedRaw = useLocal(store.watched(course.slug));
  const idsRaw = useLocal(store.playlist(course.slug));
  const done = useMemo(() => parseList(watchedRaw), [watchedRaw]);
  const ids = useMemo(() => parseList(idsRaw), [idsRaw]);
  // origin ของหน้าใช้ประกอบลิงก์เครื่องเล่น (ฝั่งเซิร์ฟเวอร์ยังไม่รู้ → ยังไม่ใส่ iframe)
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => null,
  );
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  // ค่าล่าสุดสำหรับตัวรับข้อความ (ไม่ต้องผูก listener ใหม่ทุกครั้งที่ state เปลี่ยน)
  const live = useRef({ done, ids, current: null as string | null, maxT: 0, dur: 0 });
  useEffect(() => {
    live.current.done = done;
    live.current.ids = ids;
  }, [done, ids]);

  const next = firstUndone(ids, done, total);
  const watchedCount = Math.min(done.length, total);
  const finished = watchedCount >= total;

  function send(func: string, args: unknown[] = []) {
    frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), YT);
  }

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !origin) return;
    const post = (m: object) => frame.contentWindow?.postMessage(JSON.stringify(m), YT);
    const cmd = (func: string, args: unknown[] = []) => post({ event: "command", func, args });

    const markDone = (id: string) => {
      const L = live.current;
      if (L.done.includes(id)) return;
      L.done = [...L.done, id];
      writeLocal(store.watched(course.slug), JSON.stringify(L.done));
    };

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== YT || e.source !== frame.contentWindow) return;
      let d: { event?: string; info?: Record<string, unknown> };
      try {
        d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (!d || (d.event !== "infoDelivery" && d.event !== "initialDelivery") || !d.info) return;
      const info = d.info as {
        playlist?: string[];
        videoData?: { video_id?: string };
        duration?: number;
        playbackRate?: number;
        currentTime?: number;
        playerState?: number;
      };
      const L = live.current;

      if (Array.isArray(info.playlist) && info.playlist.length && JSON.stringify(info.playlist) !== JSON.stringify(L.ids)) {
        L.ids = info.playlist.slice();
        writeLocal(store.playlist(course.slug), JSON.stringify(L.ids));
      }
      const vid = info.videoData?.video_id;
      if (vid && vid !== L.current) {
        L.current = vid;
        L.maxT = 0;
        L.dur = 0;
        setCurrent(vid);
        const ix = L.ids.indexOf(vid);
        const allowed = firstUndone(L.ids, L.done, total);
        if (ix > allowed) cmd("playVideoAt", [allowed]);
      }
      if (typeof info.duration === "number" && info.duration > 0) L.dur = info.duration;
      if (typeof info.playbackRate === "number" && info.playbackRate > 1) cmd("setPlaybackRate", [1]);
      if (typeof info.currentTime === "number" && L.current) {
        const t = info.currentTime;
        if (t > L.maxT + 3) cmd("seekTo", [L.maxT, true]);
        else if (t > L.maxT) L.maxT = t;
        if (L.dur && L.maxT >= L.dur - 2) markDone(L.current);
      }
      if (typeof info.playerState === "number") {
        setPlaying(info.playerState === 1 || info.playerState === 3);
        if (info.playerState === 0 && L.current && L.dur && L.maxT >= L.dur - 5) markDone(L.current);
      }
    };

    window.addEventListener("message", onMessage);
    const listen = () => post({ event: "listening", id: 1, channel: "widget" });
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onLoad = () => {
      listen();
      timers.push(setTimeout(listen, 1500), setTimeout(listen, 4000));
    };
    frame.addEventListener("load", onLoad);
    return () => {
      window.removeEventListener("message", onMessage);
      frame.removeEventListener("load", onLoad);
      timers.forEach(clearTimeout);
    };
  }, [origin, course.slug, total]);

  if (!course.playlist) return null;
  const src = origin
    ? `${YT}/embed/videoseries?list=${course.playlist}&enablejsapi=1&controls=0&disablekb=1&rel=0&modestbranding=1&playsinline=1&origin=${encodeURIComponent(origin)}`
    : null;
  const currentIndex = current ? ids.indexOf(current) : -1;

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div>
          <div className={`${s.photo} ${s.now} relative aspect-video rounded-[1.25rem] bg-dkc-ink`}>
            {src ? (
              <iframe
                ref={frameRef}
                src={src}
                title={`เพลย์ลิสต์ ${topic}`}
                allow="autoplay; encrypted-media; picture-in-picture"
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute inset-0 h-full w-full"
              />
            ) : null}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => send(playing ? "pauseVideo" : "playVideo")}
              className={`${s.cta} inline-flex h-12 items-center gap-2 rounded-xl bg-dkc-ink px-6 font-semibold text-white`}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? "หยุดชั่วคราว" : "เล่นวิดีโอ"}
            </button>
            <div className="min-w-48 flex-1">
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold text-dkc-ink">
                  ดูแล้ว <span className="face-display text-lg">{watchedCount}</span>/{total} วิดีโอ
                </span>
                <span className="text-dkc-ink/60">ต้องดูทุกคลิปจนจบ ข้ามไม่ได้</span>
              </p>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-dkc-ink/10">
                <div className={`${s.fill} h-full rounded-full bg-dkc-mint`} style={{ width: `${(watchedCount / total) * 100}%` }} />
              </div>
            </div>
          </div>
        </div>

        <ol className="space-y-1.5" aria-label="รายการวิดีโอในหลักสูตร">
          {course.lessons.map((l, i) => {
            const id = ids[i];
            const isDone = !!id && done.includes(id);
            const locked = i > next;
            const isNow = i === currentIndex;
            return (
              <li key={i} className={s.reveal} style={{ animationDelay: `${150 + i * 45}ms` }}>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => send("playVideoAt", [i])}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    isNow ? "bg-dkc-ink text-white" : isDone ? "bg-dkc-soft text-dkc-ink hover:bg-dkc-mint/40" : locked ? "cursor-not-allowed text-dkc-ink/40" : "text-dkc-ink hover:bg-dkc-soft"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 flex-none items-center justify-center rounded-full ${
                      isDone ? "bg-dkc-mint text-dkc-ink" : isNow ? "bg-dkc-mint text-dkc-ink" : locked ? "bg-dkc-ink/8" : "border-2 border-dkc-ink"
                    }`}
                  >
                    {isDone ? <Check className="h-4 w-4" /> : locked ? <Lock className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[11px] font-semibold ${isNow ? "text-dkc-mint" : "text-dkc-ink/55"}`}>{i === 0 ? "บทนำ" : `เกมที่ ${i}`}</span>
                    <span className="block truncate text-sm font-semibold">
                      {l.name} <span className={`font-normal ${isNow ? "text-white/70" : "text-dkc-ink/60"}`}>{l.th}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mt-16 border-t-2 border-dkc-ink/10 pt-12">
        {finished ? (
          <QuizBlock slug={course.slug} topic={topic} area={area} questions={quiz} />
        ) : (
          <div className="flex flex-wrap items-center gap-5 rounded-[1.25rem] bg-dkc-soft p-6 sm:p-8">
            <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-dkc-ink text-dkc-mint">
              <Lock className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xl font-bold text-dkc-ink">ดูวิดีโอให้ครบทุกคลิปเพื่อปลดล็อกแบบทดสอบและเกียรติบัตร</p>
              <p className="mt-1 text-dkc-ink/65">
                เหลืออีก {total - watchedCount} คลิป · ความคืบหน้าจำไว้ในเบราว์เซอร์นี้ กลับมาเรียนต่อได้
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
