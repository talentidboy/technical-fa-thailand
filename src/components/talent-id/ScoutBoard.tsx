"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2, Star } from "lucide-react";
import { saveEvaluation } from "@/app/talent-id/manage/actions";
import { GRADES, GRADE_TONE, footLabel, posLabel, teamColor, teamName } from "@/lib/talent-id/constants";
import { BEHAVIOURS, MARKS, MARK_ORDER, PERFORMANCE, POTENTIAL, SIDES, STYLES, isBlank, missing, stylesFor, videoUrl, type Mark, type Sheet } from "@/lib/talent-id/scout-sheet";
import { MARK_ICON } from "./SheetSummary";
import { T, tf } from "./TidUi";

// กระดานประเมินของสเกาต์ (ข้อมูลลับ): รายชื่อเป็นการ์ดรูปหน้า + เบอร์เสื้อ → แตะ 1 คน = เปิดใบประเมินเต็มจอ → กด "คนต่อไป"
// บันทึกอัตโนมัติทุกครั้งที่กด · เน็ตหลุด = เก็บค่าไว้ในหน้าแล้วส่งใหม่เอง
export type ScoutRow = {
  entryId: number;
  bib: string | null;
  shirtNo: number | null;
  team: number | null;
  name: string;
  code: string;
  position: string | null;
  birthYear: number | null;
  club: string | null;
  school: string | null;
  heightCm: number | null;
  foot: string | null;
  photo: string | null;
  checkedIn: boolean;
  sheet: Sheet;
  /** สรุปของสเกาต์ทุกคน (เฉพาะหน้าของเจ้าหน้าที่) */
  all?: { scouts: number; avg: string | null };
};
type SaveState = { at: "saving" | "saved" | "retry" | "error"; text?: string };

const RETRY_MS = 5000;

export function ScoutBoard({ rows }: { rows: ScoutRow[] }) {
  const [q, setQ] = useState("");
  const [team, setTeam] = useState<number | null>(null);
  const [todo, setTodo] = useState(false);
  const [edits, setEdits] = useState<Record<number, Sheet>>({});
  const [saves, setSaves] = useState<Record<number, SaveState>>({});
  const queue = useRef(new Map<number, Sheet>()); // ค่าล่าสุดที่ยังไม่ได้ส่ง (คนละ 1 ใบ)
  const busy = useRef(new Set<number>());
  const latest = useRef(new Map<number, Sheet>()); // ใบล่าสุดเสมอ (ช่องพิมพ์บันทึกช้ากว่าการกดปุ่ม จึงห้ามใช้ค่าเก่าทับ)
  const listScroll = useRef(0);
  const pushed = useRef(false);

  // คนที่เปิดอยู่อยู่ใน URL (?p=) → ปุ่มย้อนกลับของโทรศัพท์พากลับไปรายชื่อ
  const openId = Number(useSearchParams().get("p"));
  const sheetOf = (r: ScoutRow) => edits[r.entryId] ?? r.sheet;

  const teams = useMemo(() => [...new Set(rows.map((r) => r.team).filter((t): t is number => t != null))].sort((a, b) => a - b), [rows]);
  const list = rows.filter((r) => {
    const t = q.trim().toLowerCase();
    const hit = !t || (/^\d{1,2}$/.test(t) ? String(r.shirtNo ?? "") === t : [r.bib, r.name, r.code].some((v) => v?.toLowerCase().includes(t)));
    return hit && (team == null || r.team === team) && (!todo || r.entryId === openId || missing(sheetOf(r)).length > 0);
  });
  const done = rows.filter((r) => !missing(sheetOf(r)).length).length;
  const open = rows.find((r) => r.entryId === openId) ?? null;

  const send = async (id: number) => {
    if (busy.current.has(id)) return;
    busy.current.add(id);
    while (queue.current.has(id)) {
      const sheet = queue.current.get(id)!;
      queue.current.delete(id);
      setSaves((s) => ({ ...s, [id]: { at: "saving" } }));
      try {
        const res = await saveEvaluation(id, sheet);
        if (!queue.current.has(id))
          setSaves((s) => ({
            ...s,
            [id]: res.ok ? { at: "saved" } : { at: "error", text: res.error },
          }));
      } catch {
        // เน็ตหลุด: คืนค่าเข้าคิว (ถ้ายังไม่มีค่าใหม่กว่า) แล้วลองใหม่
        if (!queue.current.has(id)) queue.current.set(id, sheet);
        setSaves((s) => ({ ...s, [id]: { at: "retry" } }));
        setTimeout(() => void send(id), RETRY_MS);
        break;
      }
    }
    busy.current.delete(id);
  };
  const change = (r: ScoutRow, patch: Partial<Sheet>) => {
    const next = { ...(latest.current.get(r.entryId) ?? r.sheet), ...patch };
    latest.current.set(r.entryId, next);
    setEdits((e) => ({ ...e, [r.entryId]: next }));
    queue.current.set(r.entryId, next);
    void send(r.entryId);
  };

  // ปิดหน้าตอนยังบันทึกไม่เสร็จ → เบราว์เซอร์ถามก่อน
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (queue.current.size || busy.current.size) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const go = (id: number) => {
    if (!open) {
      listScroll.current = window.scrollY;
      pushed.current = true;
      window.history.pushState(null, "", `?p=${id}`);
    } else window.history.replaceState(null, "", `?p=${id}`);
  };
  const back = () => {
    if (pushed.current) window.history.back();
    else window.history.replaceState(null, "", window.location.pathname);
    pushed.current = false;
  };
  const isOpen = !!open;
  useLayoutEffect(() => {
    if (!isOpen) window.scrollTo(0, listScroll.current);
  }, [isOpen]);

  if (open) {
    // ลำดับคนต่อไปตามตัวกรองที่เลือกไว้ (ไม่อยู่ในตัวกรอง = ตามรายชื่อทั้งหมด)
    const order = list.some((r) => r.entryId === open.entryId) ? list : rows;
    const at = order.findIndex((r) => r.entryId === open.entryId);
    return <PlayerSheet key={open.entryId} row={open} sheet={sheetOf(open)} save={saves[open.entryId]} change={(p) => change(open, p)} prev={order[at - 1]} next={order[at + 1]} go={go} back={back} />;
  }

  const failed = Object.values(saves).filter((s) => s.at === "retry" || s.at === "error").length;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search" aria-label="ค้นหานักกีฬา" placeholder="พิมพ์เบอร์เสื้อ หรือชื่อ" className={`${T.input} min-h-12 text-base sm:max-w-xs`} />
        {teams.length > 0 && (
          <div role="group" aria-label="ทีม" className="flex flex-wrap gap-1.5">
            {[null, ...teams].map((t) => (
              <button
                key={t ?? 0}
                type="button"
                aria-pressed={team === t}
                onClick={() => setTeam(t)}
                style={t ? { backgroundColor: teamColor(t) } : undefined}
                className={`min-h-11 min-w-11 rounded-lg px-3 text-sm font-bold ${t ? "text-black" : "bg-tid-raised"} ${team === t ? "outline-2 outline-offset-2 outline-tid-text" : ""}`}
              >
                {t ? teamName(t) : "ทุกทีม"}
              </button>
            ))}
          </div>
        )}
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={todo} onChange={(e) => setTodo(e.target.checked)} className="h-5 w-5 accent-tid-gold-ink" /> เฉพาะคนที่ยังไม่เสร็จ
        </label>
        <p className="text-sm text-tid-muted sm:ml-auto">
          ประเมินครบ <b className={`${tf} text-lg text-tid-text`}>{done}</b> จาก {rows.length} คน
        </p>
      </div>
      {failed > 0 && (
        <p role="alert" className="mt-3 flex items-center gap-2 rounded-lg bg-tid-red-soft px-4 py-3 text-sm font-semibold text-tid-red">
          <AlertCircle aria-hidden className="h-4 w-4 flex-none" /> ยังบันทึกไม่สำเร็จ {failed} คน — อย่าเพิ่งปิดหน้านี้
        </p>
      )}

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {list.map((r) => {
          const s = sheetOf(r);
          const left = missing(s);
          return (
            <li key={r.entryId}>
              <button
                type="button"
                onClick={() => go(r.entryId)}
                className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-tid-line bg-tid-card text-left transition-colors hover:border-tid-gold-line focus-visible:border-tid-gold-ink"
              >
                <span className="relative block aspect-[4/5] w-full bg-tid-raised">
                  <Face row={r} sizes="(min-width:1280px) 220px, (min-width:640px) 33vw, 50vw" />
                </span>
                <span className="flex w-full flex-1 items-start gap-2.5 p-3">
                  <Shirt row={r} className="h-11 w-11 text-xl" />
                  <span className="min-w-0 flex-1">
                    <b className="block text-sm leading-snug">{r.name}</b>
                    <span className="mt-0.5 block text-xs text-tid-muted">{posLabel(r.position)}</span>
                  </span>
                </span>
                <span className="flex min-h-10 w-full items-center gap-2 border-t border-tid-line-soft px-3 text-xs">
                  {s.grade && <span className={`${tf} grid h-6 w-6 place-items-center rounded text-sm font-bold ${GRADE_TONE[s.grade]}`}>{s.grade}</span>}
                  <span className={left.length ? "text-tid-muted" : "font-semibold text-tid-green"}>{!left.length ? "ครบแล้ว" : isBlank(s) ? "ยังไม่ประเมิน" : `เหลือ ${left.length} ข้อ`}</span>
                  {s.watch && <Star aria-label="น่าจับตามอง" className="ml-auto h-4 w-4 fill-current text-tid-gold-ink" />}
                </span>
                {r.all && r.all.scouts > 0 && (
                  <span className="w-full px-3 pb-2.5 text-xs text-tid-dim">
                    ทุกคนรวมกัน: {r.all.scouts} ใบ · เฉลี่ย {r.all.avg ?? "—"}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="py-12 text-center text-sm text-tid-muted">{todo && !q ? "ประเมินครบทุกคนแล้ว" : "ไม่พบนักกีฬา"}</p>}
    </div>
  );
}

function Face({ row, sizes }: { row: ScoutRow; sizes: string }) {
  return row.photo ? (
    <Image src={row.photo} alt={`รูปของ ${row.name}`} fill sizes={sizes} className="object-cover object-top" />
  ) : (
    <span className="absolute inset-0 grid place-items-center text-sm text-tid-dim">ไม่มีรูป</span>
  );
}

// เบอร์เสื้อบนสีของทีม (สีเดียวกับใบให้คะแนนแบบกระดาษ)
function Shirt({ row, className }: { row: ScoutRow; className: string }) {
  return (
    <span style={{ backgroundColor: teamColor(row.team) }} className={`${tf} grid flex-none place-items-center rounded-lg font-bold leading-none text-black ${className}`}>
      {row.shirtNo ?? "–"}
    </span>
  );
}

type SheetProps = {
  row: ScoutRow;
  sheet: Sheet;
  save?: SaveState;
  change: (p: Partial<Sheet>) => void;
  prev?: ScoutRow;
  next?: ScoutRow;
  go: (id: number) => void;
  back: () => void;
};

// ใบประเมิน 1 คน: รูปหน้า + เบอร์ → กดปุ่ม 5 ข้อหลัก → เลือกคำที่ตรง → เขียนเพิ่มได้
function PlayerSheet({ row, sheet: s, save, change, prev, next, go, back }: SheetProps) {
  const own = stylesFor(row.position);
  const [allStyles, setAllStyles] = useState(() => s.style.some((k) => !own.some((g) => Object.hasOwn(STYLES[g].items, k))));
  const [badLink, setBadLink] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  // เปิดมาเห็นรูปและปุ่มทันที (จอคอม: เลื่อนพ้นหัวอีเวนต์)
  useLayoutEffect(() => {
    top.current?.scrollIntoView();
    top.current?.focus({ preventScroll: true });
  }, []);
  const flip = (k: "men" | "style", v: string) =>
    change({
      [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v],
    });
  const left = missing(s);
  const facts = [posLabel(row.position), row.birthYear && `เกิด ${row.birthYear + 543}`, row.heightCm && `สูง ${row.heightCm} ซม.`, row.foot && `เท้า${footLabel(row.foot)}`].filter(Boolean);

  return (
    <div ref={top} tabIndex={-1} className="scroll-mt-16 bg-tid-bg outline-none max-lg:fixed max-lg:inset-0 max-lg:z-50 max-lg:overflow-y-auto">
      <div className="sticky top-0 z-10 flex min-h-14 items-center justify-between gap-3 border-b border-tid-line bg-tid-bg px-4 lg:static lg:mb-6 lg:px-0">
        <button type="button" onClick={back} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold">
          <ArrowLeft aria-hidden className="h-5 w-5" /> รายชื่อ
        </button>
        <SaveNote save={save} />
      </div>

      <div className="mx-auto grid max-w-5xl gap-6 px-4 pb-28 pt-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:px-0 lg:pb-6 lg:pt-0">
        <header className="flex gap-4 lg:sticky lg:top-24 lg:block lg:self-start">
          <span className="relative block aspect-[4/5] w-28 flex-none self-start lg:w-full overflow-hidden rounded-xl bg-tid-raised">
            <Face row={row} sizes="(min-width:1024px) 240px, 112px" />
          </span>
          <div className="min-w-0 flex-1 lg:mt-4">
            <div className="flex items-center gap-2.5">
              <Shirt row={row} className="h-14 w-14 text-3xl" />
              {row.team && <b className="text-lg">ทีม {teamName(row.team)}</b>}
            </div>
            <h3 className="mt-2 text-xl font-bold leading-tight">{row.name}</h3>
            <p className="mt-1 text-sm leading-relaxed text-tid-muted">{facts.join(" · ")}</p>
            <p className="text-sm leading-relaxed text-tid-muted max-lg:line-clamp-1">{row.school ?? row.club}</p>
            <button
              type="button"
              aria-pressed={s.watch}
              onClick={() => change({ watch: !s.watch })}
              className={`mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold lg:mt-4 ${s.watch ? "bg-tid-gold text-tid-on-gold" : "bg-tid-raised hover:bg-tid-raised-hover"}`}
            >
              <Star aria-hidden className={`h-5 w-5 ${s.watch ? "fill-current" : ""}`} /> น่าจับตามอง
            </button>
          </div>
        </header>

        <div className="min-w-0 space-y-8">
          <div className="space-y-5">
            {SIDES.map((k) => (
              <Block key={k.key} title={`${k.code} ${k.th}`} hint={k.hint}>
                <div role="radiogroup" aria-label={k.th} className="grid grid-cols-4 gap-2">
                  {MARK_ORDER.map((m) => (
                    <MarkButton key={m} mark={m} side={k.th} on={s[k.key] === m} onClick={() => change({ [k.key]: s[k.key] === m ? null : m })} />
                  ))}
                </div>
              </Block>
            ))}
          </div>

          <Block title="Performance ฟอร์มวันนี้">
            <div role="radiogroup" aria-label="ฟอร์มวันนี้" className="grid grid-cols-4 gap-2">
              {[4, 3, 2, 1].map((n) => (
                <Choice key={n} label={`ฟอร์ม ${n} ${PERFORMANCE[n]}`} on={s.perf === n} tone="bg-tid-text text-tid-bg" onClick={() => change({ perf: s.perf === n ? null : n })}>
                  <span className={`${tf} text-2xl font-bold leading-none`}>{n}</span>
                  <span className="text-xs leading-tight">{PERFORMANCE[n]}</span>
                </Choice>
              ))}
            </div>
          </Block>

          <Block title="Potential ศักยภาพ">
            <div role="radiogroup" aria-label="ศักยภาพ" className="grid grid-cols-4 gap-2">
              {GRADES.map((g) => (
                <Choice key={g} label={`ศักยภาพ ${g} ${POTENTIAL[g].short}`} on={s.grade === g} tone={GRADE_TONE[g]} onClick={() => change({ grade: s.grade === g ? null : g })}>
                  <span className={`${tf} text-2xl font-bold leading-none`}>{g}</span>
                  <span className="text-xs leading-tight">{POTENTIAL[g].short}</span>
                </Choice>
              ))}
            </div>
          </Block>

          <Block title="MEN จิตใจและพฤติกรรม" hint="เลือกได้หลายข้อ">
            <Chips items={BEHAVIOURS} chosen={s.men} onFlip={(v) => flip("men", v)} />
          </Block>

          <Block title="Look Like สไตล์การเล่น" hint="เลือกได้หลายข้อ">
            <div className="space-y-4">
              {(allStyles ? Object.keys(STYLES) : own).map((g) => (
                <div key={g}>
                  {(allStyles || own.length > 1) && <p className="mb-2 text-sm text-tid-muted">{STYLES[g].label}</p>}
                  <Chips items={STYLES[g].items} chosen={s.style} onFlip={(v) => flip("style", v)} />
                </div>
              ))}
            </div>
            {own.length < Object.keys(STYLES).length && (
              <button
                type="button"
                onClick={() => setAllStyles(!allStyles)}
                className="mt-2 inline-flex min-h-11 items-center text-sm text-tid-muted underline decoration-tid-underline underline-offset-4"
              >
                {allStyles ? "แสดงเฉพาะตำแหน่งนี้" : "แสดงของตำแหน่งอื่นด้วย"}
              </button>
            )}
            <Text label="เล่นคล้ายใคร / สไตล์อื่นๆ" value={s.look} max={300} onSave={(look) => change({ look })} />
          </Block>

          <div className="space-y-4">
            <Text label="Talent พรสวรรค์ที่เห็น" value={s.talent} max={300} onSave={(talent) => change({ talent })} />
            <Text label="Comment ความเห็น" value={s.note} max={2000} rows={3} onSave={(note) => change({ note })} />
            <Text
              label="ลิงก์คลิปวิดีโอ"
              value={s.video}
              max={500}
              type="url"
              error={badLink ? "ลิงก์ไม่ถูกต้อง ยังไม่ได้บันทึก — คัดลอกลิงก์มาวางใหม่" : undefined}
              onSave={(v) => {
                const url = videoUrl(v);
                setBadLink(!!v && !url);
                if (!v || url) change({ video: url ?? "" });
              }}
            />
          </div>
          <p className="text-sm text-tid-muted">{left.length ? `ยังไม่ได้กด: ${left.join(" · ")}` : "กดครบทุกข้อหลักแล้ว"}</p>
        </div>
      </div>

      <nav
        aria-label="เปลี่ยนนักกีฬา"
        className="fixed inset-x-0 bottom-0 z-10 flex gap-2 border-t border-tid-line bg-tid-bg px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 lg:static lg:mx-auto lg:max-w-5xl lg:justify-end lg:px-0"
      >
        {prev && (
          <button type="button" onClick={() => go(prev.entryId)} className={`${T.btn2} min-h-12`}>
            <ArrowLeft aria-hidden className="h-4 w-4" /> ก่อนหน้า
          </button>
        )}
        <button type="button" onClick={() => (next ? go(next.entryId) : back())} className={`${T.btn} min-h-12 min-w-0 flex-1 lg:flex-none lg:px-6`}>
          <span className="truncate">{next ? `คนต่อไป${next.shirtNo ? ` เบอร์ ${next.shirtNo}` : ""}` : "กลับไปรายชื่อ"}</span>
          {next && <ArrowRight aria-hidden className="h-4 w-4 flex-none" />}
        </button>
      </nav>
    </div>
  );
}

function SaveNote({ save }: { save?: SaveState }) {
  if (!save) return <span className="text-sm text-tid-dim">บันทึกให้อัตโนมัติ</span>;
  if (save.at === "error" || save.at === "retry")
    return (
      <span role="alert" className="inline-flex items-center gap-1.5 text-right text-sm font-semibold text-tid-red">
        <AlertCircle aria-hidden className="h-4 w-4 flex-none" /> {save.at === "retry" ? "เน็ตหลุด กำลังลองใหม่" : save.text}
      </span>
    );
  return (
    <span role="status" className={`inline-flex items-center gap-1.5 text-sm ${save.at === "saved" ? "font-semibold text-tid-green" : "text-tid-muted"}`}>
      {save.at === "saved" ? <Check aria-hidden className="h-4 w-4" /> : <Loader2 aria-hidden className="h-4 w-4 animate-spin" />} {save.at === "saved" ? "บันทึกแล้ว" : "กำลังบันทึก"}
    </span>
  );
}

function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h4 className="text-base font-semibold">{title}</h4>
      {hint && <p className="text-sm leading-snug text-tid-muted">{hint}</p>}
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Choice({ label, on, tone, onClick, children }: { label: string; on: boolean; tone: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`flex min-h-[4.75rem] flex-col items-center justify-center gap-1.5 rounded-xl px-1 text-center transition-colors ${on ? tone : "bg-tid-raised text-tid-text-2 hover:bg-tid-raised-hover"}`}
    >
      {children}
    </button>
  );
}

const MARK_ON: Record<Mark, string> = {
  S: "bg-tid-gold text-tid-on-gold",
  G: GRADE_TONE.A,
  N: "bg-tid-text text-tid-bg",
  X: GRADE_TONE.D,
};
function MarkButton({ mark, side, on, onClick }: { mark: Mark; side: string; on: boolean; onClick: () => void }) {
  const Icon = MARK_ICON[mark];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={`${side} ${MARKS[mark]}`}
      onClick={onClick}
      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs transition-colors ${on ? MARK_ON[mark] : "bg-tid-raised text-tid-text-2 hover:bg-tid-raised-hover"}`}
    >
      <Icon aria-hidden className={`h-5 w-5 ${mark === "S" && on ? "fill-current" : ""}`} strokeWidth={2.75} /> {MARKS[mark]}
    </button>
  );
}

function Chips({ items, chosen, onFlip }: { items: Record<string, string>; chosen: string[]; onFlip: (k: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(items).map(([k, label]) => {
        const on = chosen.includes(k);
        return (
          <button
            key={k}
            type="button"
            aria-pressed={on}
            onClick={() => onFlip(k)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-left text-sm transition-colors ${on ? "border-tid-gold bg-tid-gold font-semibold text-tid-on-gold" : "border-tid-line-strong bg-tid-card hover:bg-tid-hover"}`}
          >
            {on && <Check aria-hidden className="h-4 w-4 flex-none" strokeWidth={3} />} {label}
          </button>
        );
      })}
    </div>
  );
}

// ช่องพิมพ์: บันทึกเมื่อหยุดพิมพ์ครู่หนึ่งหรือออกจากช่อง (กด "คนต่อไป" ทันทีก็ไม่หาย)
function Text({ label, value, max, rows, type = "text", error, onSave }: { label: string; value: string; max: number; rows?: number; type?: string; error?: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(value);
  const saved = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const commit = (v: string) => {
    clearTimeout(timer.current);
    if (v.trim() === saved.current) return;
    saved.current = v.trim();
    onSave(v.trim());
  };
  const props = {
    value: text,
    maxLength: max,
    "aria-invalid": !!error,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const v = e.target.value;
      setText(v);
      clearTimeout(timer.current);
      if (type !== "url") timer.current = setTimeout(() => commit(v), 1200);
    },
    onBlur: () => commit(text),
    className: `${T.input} text-base`,
  };
  return (
    <label className="mt-2 block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {rows ? <textarea rows={rows} {...props} /> : <input type={type === "url" ? "text" : type} inputMode={type === "url" ? "url" : undefined} {...props} />}
      {error && (
        <span role="alert" className="mt-1 block text-sm text-tid-red">
          {error}
        </span>
      )}
    </label>
  );
}
