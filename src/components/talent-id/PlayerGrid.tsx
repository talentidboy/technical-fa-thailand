"use client";

import { Thumb } from "@/components/ui/Thumb";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, Camera, Columns3, Download, Merge, Pencil, Search, Trash2, Undo2, X } from "lucide-react";
import { useStoredValue } from "@/app/calendar/useStoredValue";
import { POSITIONS, formatNationalId, isPosition, posLabel, posLabels, posList } from "@/lib/talent-id/constants";
import { PLAYER_FIELDS, type PlayerField } from "@/lib/talent-id/player-fields";
import type { GridRow } from "@/lib/talent-id/players";
import { bulkUpdatePlayers, deletePlayerRows, mergePlayerRows, updatePlayerField } from "@/app/talent-id/manage/players/grid-actions";
import { T } from "./TidUi";
import { GridDialog, MergePanel } from "./PlayerMerge";
import { PhotoPanel } from "./PlayerPhoto";

// ฐานข้อมูลนักกีฬาแบบตาราง (ใช้แบบ Airtable): ค้นหา กรอง เรียง ซ่อน/แสดงคอลัมน์ · คลิกช่องแล้วพิมพ์/ดับเบิลคลิกเพื่อแก้ ·
// คัดลอก/วางได้ทั้งช่องเดียวและหลายช่อง (วางจาก Excel/Google Sheets) · เลือกหลายแถว → แก้พร้อมกัน รวมคนซ้ำ ส่งออก ลบ
// โหลดทั้งฐานข้อมูลมาที่หน้าจอครั้งเดียว (ค้น/กรอง/เรียงทันที) แล้ววาดเฉพาะแถวที่มองเห็น

export type SourceCol = {
  key: string;
  label: string;
  kind: "bool" | "number" | "link" | "text";
};
type Group = "player" | "contact" | "system" | "source";
type Col = {
  key: string;
  label: string;
  width: number;
  group: Group;
  field?: PlayerField;
  /** คอลัมน์จาก Airtable — แก้ได้เหมือนช่องอื่น */
  src?: SourceCol["kind"];
  value: (r: GridRow) => string | number | boolean | null;
  show: (r: GridRow) => string;
  edit?: (r: GridRow) => string;
  align?: "right" | "center";
  def: boolean;
};

const editable = (c: Col | undefined) => !!c && !!(c.field || c.src);
const ROW_H = 38;
const HEAD_H = 40;
const SEL_W = 68;
const OVERSCAN = 8;
const GROUPS: Record<Group, string> = {
  player: "ข้อมูลนักกีฬา",
  contact: "ติดต่อ / บัตรประชาชน",
  system: "ระบบ",
  source: "ข้อมูลจาก Airtable (แก้ได้)",
};

const dmy = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${Number(iso.slice(0, 4)) + 543}` : "");
const be = (y: number | null) => (y ? String(y + 543) : "");
const opt = (map: Record<string, string>, k: string | null) => (k ? (map[k] ?? k) : "");
const str = (v: unknown) => (v == null ? "" : String(v));

function field(key: PlayerField, width: number, group: Group, def: boolean, extra: Partial<Col> = {}): Col {
  const f = PLAYER_FIELDS[key];
  const get = (r: GridRow) => r[key] as string | number | null;
  const options = "options" in f ? (f.options as Record<string, string>) : null;
  return {
    key,
    label: f.label,
    width,
    group,
    def,
    field: key,
    value: get,
    show: (r) => (options ? opt(options, get(r) as string | null) : str(get(r))),
    edit: (r) => str(get(r)),
    ...extra,
  };
}

const ORDER = (
  "code firstName lastName nameEn nickname src.longlist dob birthYear age weightKg heightCm bmi nationalId school src.schoolEn club position position2 foot src.style src.talent src.region src.eventRegion " +
  "phone guardianPhone lineId province email src.shirt src.remark src.injury src.event2026 src.round2 src.team src.scout1 src.scout2 src.scout3 src.scout4 src.scout5 src.scout6 src.rating src.grade src.hudl " +
  "src.finalist src.finalist2 src.analyst src.top44 src.campShirt src.venue guardianName gender login events watch notes createdAt"
).split(" ");
const ageOf = (dob: string | null) => {
  if (!dob) return null;
  const now = new Date().toISOString().slice(0, 10);
  return Number(now.slice(0, 4)) - Number(dob.slice(0, 4)) - (now.slice(5) < dob.slice(5) ? 1 : 0);
};
const bmiOf = (r: GridRow) => (r.weightKg && r.heightCm ? Math.round((r.weightKg / (r.heightCm / 100) ** 2) * 10) / 10 : null);

function buildCols(sources: SourceCol[]): Col[] {
  const cols: Col[] = [
    { key: "code", label: "Player ID", width: 104, group: "system", def: true, value: (r) => r.code, show: (r) => r.code },
    field("firstName", 156, "player", true),
    field("lastName", 160, "player", true),
    field("nickname", 104, "player", true),
    field("nameEn", 190, "player", true),
    field("gender", 76, "player", false),
    field("dob", 112, "player", true, { show: (r) => dmy(r.dob), edit: (r) => dmy(r.dob) }),
    field("birthYear", 88, "player", true, { align: "right", show: (r) => be(r.birthYear), edit: (r) => be(r.birthYear) }),
    field("position", 230, "player", true, { show: (r) => (isPosition(r.position) ? POSITIONS[r.position] : r.position ? posLabel(r.position) : "") }),
    field("position2", 240, "player", true, { show: (r) => posLabels(r.position2) }),
    field("foot", 112, "player", true),
    field("heightCm", 96, "player", true, { align: "right" }),
    field("weightKg", 100, "player", true, { align: "right" }),
    field("club", 190, "player", true),
    field("school", 210, "player", true),
    field("province", 120, "player", true),
    field("phone", 132, "contact", true),
    field("guardianName", 160, "contact", false),
    field("guardianPhone", 132, "contact", true),
    field("email", 210, "contact", true),
    field("lineId", 130, "contact", true),
    field("nationalId", 166, "contact", true, { show: (r) => formatNationalId(r.nationalId).replace(/^—$/, "") }),
    { key: "age", label: "อายุ", width: 70, group: "player", def: true, align: "right", value: (r) => ageOf(r.dob), show: (r) => str(ageOf(r.dob)) },
    { key: "bmi", label: "BMI", width: 76, group: "player", def: true, align: "right", value: bmiOf, show: (r) => str(bmiOf(r)) },
    { key: "login", label: "บัญชีเข้าสู่ระบบ", width: 128, group: "system", def: true, value: (r) => r.login, show: (r) => (r.login ? "มีบัญชี" : "") },
    { key: "events", label: "อีเวนต์", width: 78, group: "system", def: true, align: "right", value: (r) => r.events, show: (r) => (r.events ? String(r.events) : "") },
    { key: "watch", label: "น่าจับตามอง", width: 106, group: "system", def: false, align: "center", value: (r) => r.watch, show: (r) => (r.watch ? "★" : "") },
    {
      key: "notes",
      label: "ต้องตรวจ",
      width: 92,
      group: "system",
      def: true,
      align: "right",
      value: (r) => r.notes.length,
      show: (r) => (r.notes.length ? `${r.notes.length} ข้อ` : ""),
    },
    { key: "createdAt", label: "เพิ่มเมื่อ", width: 112, group: "system", def: false, value: (r) => r.createdAt, show: (r) => dmy(r.createdAt.slice(0, 10)) },
  ];
  for (const s of sources) {
    const get = (r: GridRow) => (r.src as Record<string, string | number | boolean | undefined>)[s.key] ?? null;
    cols.push({
      key: `src.${s.key}`,
      label: s.label,
      width: s.kind === "bool" ? Math.max(96, s.label.length * 8 + 28) : s.kind === "number" ? 120 : 150,
      group: "source",
      src: s.kind,
      edit: (r) => (get(r) === true ? "1" : str(get(r))),
      def: true,
      align: s.kind === "bool" ? "center" : s.kind === "number" ? "right" : undefined,
      value: get,
      show: (r) => {
        const v = get(r);
        return v === true ? "✓" : str(v);
      },
    });
  }
  // เรียงเหมือนคอลัมน์ในไฟล์ Airtable · ช่องของระบบอยู่ท้าย
  const at = (k: string) => (ORDER.includes(k) ? ORDER.indexOf(k) : ORDER.length);
  return cols.sort((a, b) => at(a.key) - at(b.key));
}

// ข้อความค้นหา: ตัวอักษรไม่สนพิมพ์เล็ก/ใหญ่และช่องว่าง · ตัวเลข 4 หลักขึ้นไปค้นในเบอร์โทร/เลขบัตรแบบไม่สนขีด
const fold = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/\s+/g, "");
function matches(r: GridRow, q: string, digits: string) {
  if (!q) return true;
  const hay = [r.code, r.firstName + r.lastName, r.nickname, r.nameEn, r.club, r.school, r.province, r.email, r.lineId, r.guardianName].map(fold);
  if (hay.some((h) => h.includes(q))) return true;
  return (
    digits.length >= 4 &&
    [r.phone, r.guardianPhone, r.nationalId].some((v) =>
      String(v ?? "")
        .replace(/\D/g, "")
        .includes(digits),
    )
  );
}

type Filters = { pos: string; year: string; account: string; flag: string };
const NO_FILTERS: Filters = { pos: "", year: "", account: "", flag: "" };
const FLAG_FILTERS: Record<string, { label: string; test: (r: GridRow) => boolean }> = {
  review: { label: "มีหมายเหตุให้ตรวจ", test: (r) => r.notes.length > 0 },
  noid: { label: "ไม่มีเลขบัตรประชาชน", test: (r) => !r.nationalId },
  nodob: { label: "ไม่มีวันเกิด", test: (r) => !r.dob },
  nophoto: { label: "ไม่มีรูป", test: (r) => !r.photo },
  watch: { label: "น่าจับตามอง", test: (r) => r.watch },
};

const cellKey = (id: number, key: string) => `${id}:${key}`;
type Sort = { key: string; dir: 1 | -1 } | null;
type Msg = { tone: "ok" | "error"; text: string } | null;
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

export function PlayerGrid({ rows, sources, gender }: { rows: GridRow[]; sources: SourceCol[]; gender: string }) {
  const allCols = useMemo(() => buildCols(sources), [sources]);
  const defaultVisible = useMemo(() => allCols.filter((c) => c.def).map((c) => c.key), [allCols]);
  const [visibleKeys, setVisibleKeys] = useStoredValue<string[]>("tid-player-grid-cols:v2", defaultVisible, isStringArray);
  const cols = useMemo(() => {
    const set = new Set(visibleKeys);
    const list = allCols.filter((c) => set.has(c.key) || c.key === "firstName" || c.key === "lastName");
    return list;
  }, [allCols, visibleKeys]);

  // ข้อมูล: แถวจากเซิร์ฟเวอร์ + แถวที่เพิ่งแก้ (รอโหลดหน้าใหม่) · เซิร์ฟเวอร์ส่งชุดใหม่มา → ล้างของที่แก้ค้างไว้
  const [base, setBase] = useState(rows);
  const [patch, setPatch] = useState<Record<number, GridRow>>({});
  if (base !== rows) {
    setBase(rows);
    setPatch({});
  }
  const data = useMemo(() => rows.map((r) => patch[r.id] ?? r), [rows, patch]);

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<Sort>(null);
  const view = useMemo(() => {
    const q = fold(query);
    const digits = query.replace(/\D/g, "");
    const flagTest = filters.flag.startsWith("src.") ? (r: GridRow) => (r.src as Record<string, unknown>)[filters.flag.slice(4)] === true : FLAG_FILTERS[filters.flag]?.test;
    let list = data.filter(
      (r) =>
        matches(r, q, digits) &&
        (!filters.pos || (filters.pos === "none" ? !isPosition(r.position) : r.position === filters.pos)) &&
        (!filters.year || (filters.year === "none" ? !r.birthYear : String(r.birthYear) === filters.year)) &&
        (!filters.account || (filters.account === "yes") === r.login) &&
        (!flagTest || flagTest(r)),
    );
    if (sort) {
      const col = allCols.find((c) => c.key === sort.key);
      if (col) {
        const collator = new Intl.Collator("th", { numeric: true });
        list = [...list].sort((a, b) => {
          const x = col.value(a);
          const y = col.value(b);
          const ex = x == null || x === "" || x === false;
          const ey = y == null || y === "" || y === false;
          if (ex || ey) return ex === ey ? 0 : ex ? 1 : -1; // ช่องว่างอยู่ท้ายเสมอ
          const c = typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
          return c * sort.dir;
        });
      }
    }
    return list;
  }, [data, query, filters, sort, allCols]);
  const years = useMemo(() => [...new Set(data.map((r) => r.birthYear).filter((y): y is number => y != null))].sort((a, b) => b - a), [data]);
  const boolSources = sources.filter((s) => s.kind === "bool");
  const filtered = !!query || Object.values(filters).some(Boolean);

  // ---------- เลือกแถว ----------
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const lastPick = useRef<number | null>(null);
  const liveSelected = useMemo(() => {
    const ids = new Set(data.map((r) => r.id));
    return new Set([...selected].filter((id) => ids.has(id)));
  }, [selected, data]);
  const selectedRows = useMemo(() => view.filter((r) => liveSelected.has(r.id)), [view, liveSelected]);
  const allInView = view.length > 0 && view.every((r) => liveSelected.has(r.id));
  const toggleRow = (idx: number, shift: boolean) => {
    const id = view[idx].id;
    const next = new Set(liveSelected);
    const on = !next.has(id);
    if (shift && lastPick.current != null) {
      const [a, b] = [Math.min(lastPick.current, idx), Math.max(lastPick.current, idx)];
      for (let i = a; i <= b; i++)
        if (on) next.add(view[i].id);
        else next.delete(view[i].id);
    } else if (on) next.add(id);
    else next.delete(id);
    lastPick.current = idx;
    setSelected(next);
  };

  // ---------- เลื่อนดู (วาดเฉพาะแถวที่เห็น) ----------
  const box = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState(0);
  const [boxH, setBoxH] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxH(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const onScroll = () => {
    const el = box.current;
    if (el) setStart(Math.floor(el.scrollTop / ROW_H));
  };
  const first = Math.max(0, start - OVERSCAN);
  const last = Math.min(view.length, start + Math.ceil(boxH / ROW_H) + OVERSCAN);
  const totalW = SEL_W + cols.reduce((t, c) => t + c.width, 0);
  const stickyLeft = (key: string) => (key === "firstName" ? SEL_W : key === "lastName" ? SEL_W + (cols.find((c) => c.key === "firstName")?.width ?? 0) : null);

  // ---------- ช่องที่เลือก + แก้ไข ----------
  const [active, setActive] = useState<{ id: number; key: string } | null>(null);
  type Editing = { id: number; key: string; draft: string } | null;
  const [editing, setEditingState] = useState<Editing>(null);
  // ref คู่กับ state: กันบันทึกซ้ำ (คลิกช่องอื่น + ช่องแก้ไขเสียโฟกัส เกิดพร้อมกัน)
  const editRef = useRef<Editing>(null);
  const setEditing = (v: Editing) => {
    editRef.current = v;
    setEditingState(v);
  };
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<Msg>(null);
  const undo = useRef<{ id: number; key: string; raw: string; label: string }[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const rowIdx = active ? view.findIndex((r) => r.id === active.id) : -1;
  const colIdx = active ? cols.findIndex((c) => c.key === active.key) : -1;

  const reveal = useCallback(
    (r: number, c: number) => {
      const el = box.current;
      if (!el) return;
      const top = r * ROW_H;
      if (top < el.scrollTop) el.scrollTop = top;
      else if (top + ROW_H > el.scrollTop + el.clientHeight - HEAD_H) el.scrollTop = top + ROW_H - el.clientHeight + HEAD_H;
      const col = cols[c];
      if (!col || stickyLeft(col.key) != null) return;
      const left = SEL_W + cols.slice(0, c).reduce((t, x) => t + x.width, 0);
      const pinned = SEL_W + cols.filter((x) => stickyLeft(x.key) != null).reduce((t, x) => t + x.width, 0);
      if (left - pinned < el.scrollLeft) el.scrollLeft = left - pinned;
      else if (left + col.width > el.scrollLeft + el.clientWidth) el.scrollLeft = left + col.width - el.clientWidth;
    },
    // stickyLeft ขึ้นกับ cols เท่านั้น
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cols],
  );
  const move = (dr: number, dc: number) => {
    if (!view.length || !cols.length) return;
    const r = Math.max(0, Math.min(view.length - 1, (rowIdx < 0 ? 0 : rowIdx) + dr));
    const c = Math.max(0, Math.min(cols.length - 1, (colIdx < 0 ? 0 : colIdx) + dc));
    setActive({ id: view[r].id, key: cols[c].key });
    reveal(r, c);
  };

  const save = useCallback(async (row: GridRow, col: Col, raw: string, opts: { quiet?: boolean; noUndo?: boolean } = {}) => {
    if (!editable(col)) return false;
    const before = col.edit?.(row) ?? "";
    if (raw.trim() === before.trim()) return true;
    const k = cellKey(row.id, col.key);
    setSaving((s) => new Set(s).add(k));
    const res = await updatePlayerField(row.id, col.key, raw);
    setSaving((s) => {
      const n = new Set(s);
      n.delete(k);
      return n;
    });
    if (!res.ok) {
      setMsg({ tone: "error", text: `${row.code} · ${res.error}` });
      return false;
    }
    setPatch((p) => ({ ...p, [row.id]: res.row }));
    if (!opts.noUndo) {
      undo.current = [
        ...undo.current.slice(-49),
        {
          id: row.id,
          key: col.key,
          raw: before,
          label: `${row.code} ${col.label}`,
        },
      ];
      setUndoCount(undo.current.length);
    }
    if (!opts.quiet) setMsg(res.message ? { tone: "ok", text: `${row.code} · ${res.message}` } : null);
    return true;
  }, []);

  const startEdit = (draft?: string) => {
    if (rowIdx < 0 || colIdx < 0) return;
    const col = cols[colIdx];
    const row = view[rowIdx];
    if (col.src === "bool") return void save(row, col, col.value(row) === true ? "" : "1");
    if (!editable(col)) {
      setMsg({
        tone: "error",
        text: col.key === "login" ? "บัญชีสร้างเองเมื่อมีเลขบัตร + วันเกิด · ตั้งรหัสผ่านใหม่ได้ในแฟ้มนักกีฬา" : "ช่องนี้ระบบคำนวณให้ — แก้ไม่ได้",
      });
      return;
    }
    setEditing({
      id: row.id,
      key: col.key,
      draft: draft ?? col.edit?.(row) ?? "",
    });
  };
  const commit = async (then?: [number, number], value?: string) => {
    const cur = editRef.current;
    if (!cur) return;
    editRef.current = null;
    const row = data.find((r) => r.id === cur.id);
    const col = cols.find((c) => c.key === cur.key);
    const draft = value ?? cur.draft;
    setEditing(null);
    box.current?.focus({ preventScroll: true });
    if (then) move(...then);
    if (row && col) await save(row, col, draft);
  };

  const doUndo = async () => {
    const last = undo.current.pop();
    setUndoCount(undo.current.length);
    if (!last) return;
    const row = data.find((r) => r.id === last.id);
    const col = allCols.find((c) => c.key === last.key);
    if (row && col && (await save(row, col, last.raw, { noUndo: true }))) setMsg({ tone: "ok", text: `ย้อนกลับ: ${last.label}` });
  };

  // วางจาก Excel/Sheets: หลายบรรทัด = ลงแถวถัดไป · คั่นด้วย Tab = ช่องถัดไปทางขวา (ข้ามคอลัมน์ที่แก้ไม่ได้)
  const paste = async (text: string) => {
    if (rowIdx < 0 || colIdx < 0) return;
    const grid = text
      .replace(/\r\n?/g, "\n")
      .replace(/\n$/, "")
      .split("\n")
      .map((l) => l.split("\t"));
    const jobs: [GridRow, Col, string][] = [];
    grid.forEach((line, i) => {
      const row = view[rowIdx + i];
      if (!row) return;
      line.forEach((v, j) => {
        const col = cols[colIdx + j];
        if (editable(col)) jobs.push([row, col, v]);
      });
    });
    if (!jobs.length) return setMsg({ tone: "error", text: "วางไม่ได้: ช่องนี้แก้ไม่ได้" });
    if (jobs.length > 500)
      return setMsg({
        tone: "error",
        text: `วางได้ครั้งละไม่เกิน 500 ช่อง (ข้อมูลที่คัดลอกมามี ${jobs.length} ช่อง)`,
      });
    let ok = 0;
    const errors: string[] = [];
    for (let i = 0; i < jobs.length; i += 4)
      await Promise.all(
        jobs.slice(i, i + 4).map(async ([row, col, v]) => {
          const res = await save(row, col, v, { quiet: true });
          if (res) ok++;
          else errors.push(row.code);
        }),
      );
    if (jobs.length > 1)
      setMsg(
        errors.length
          ? {
              tone: "error",
              text: `วางสำเร็จ ${ok} ช่อง · ไม่สำเร็จ ${errors.length} ช่อง (${errors.slice(0, 5).join(", ")})`,
            }
          : { tone: "ok", text: `วางแล้ว ${ok} ช่อง` },
      );
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (editing || e.target !== e.currentTarget) return;
    const mod = e.ctrlKey || e.metaKey;
    const keys: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    };
    if (keys[e.key]) {
      e.preventDefault();
      move(...keys[e.key]);
    } else if (e.key === "Tab" && active) {
      e.preventDefault();
      move(0, e.shiftKey ? -1 : 1);
    } else if (e.key === "Enter" || e.key === "F2") {
      e.preventDefault();
      startEdit();
    } else if (e.key === "Escape") setActive(null);
    else if ((e.key === "Delete" || e.key === "Backspace") && rowIdx >= 0 && colIdx >= 0) {
      e.preventDefault();
      if (editable(cols[colIdx])) void save(view[rowIdx], cols[colIdx], "");
    } else if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      void doUndo();
    } else if (mod && e.key.toLowerCase() === "c" && rowIdx >= 0 && colIdx >= 0) {
      const col = cols[colIdx];
      void navigator.clipboard?.writeText((col.edit ?? col.show)(view[rowIdx]));
      setMsg({ tone: "ok", text: "คัดลอกแล้ว" });
    } else if (!mod && !e.altKey && e.key.length === 1 && rowIdx >= 0) {
      const col = cols[colIdx];
      e.preventDefault();
      if (col?.src === "bool" && e.key !== " ") return;
      startEdit(col?.field && ["select", "multi"].includes(PLAYER_FIELDS[col.field].kind) ? undefined : e.key);
    }
  };

  // ---------- หน้าต่าง: แก้หลายคน · รวม · ลบ ----------
  const [dialog, setDialog] = useState<"bulk" | "merge" | "delete" | "cols" | null>(null);
  const [photoOf, setPhotoOf] = useState<number | null>(null);
  const photoRow = photoOf == null ? undefined : data.find((r) => r.id === photoOf);
  const [busy, setBusy] = useState(false);
  const runBulk = async (fn: () => Promise<{ ok: true; message: string } | { ok: false; error: string }>) => {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (!res.ok) return setMsg({ tone: "error", text: res.error });
    setMsg({ tone: "ok", text: res.message });
    setDialog(null);
    setSelected(new Set());
    setActive(null);
  };

  const exportCsv = () => {
    const list = selectedRows.length ? selectedRows : view;
    const cell = (v: string) => {
      const s = /^0\d+$|^\d{12,}$/.test(v) ? `="${v}"` : v; // เลขขึ้นต้น 0 / เลขยาว → ให้ Excel เก็บเป็นข้อความ
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [cols.map((c) => cell(c.label)).join(","), ...list.map((r) => cols.map((c) => cell(c.key === "nationalId" ? (r.nationalId ?? "") : c.show(r))).join(","))].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `talent-id-players-${gender === "F" ? "women" : "men"}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const editingCol = editing ? cols.find((c) => c.key === editing.key) : null;
  const selectCls = `${T.input} !w-auto !py-2`;

  return (
    <div className="flex flex-col gap-3">
      {/* แถบเครื่องมือ */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[min(100%,15rem)] flex-[2]">
          <span className="sr-only">ค้นหานักกีฬา</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-tid-faint" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ค้นหา ชื่อ / Player ID / เลขบัตร / เบอร์โทร / โรงเรียน" className={`${T.input} !py-2 pl-9`} />
        </label>
        <select aria-label="ตำแหน่ง" value={filters.pos} onChange={(e) => setFilters({ ...filters, pos: e.target.value })} className={selectCls}>
          <option value="">ทุกตำแหน่ง</option>
          {Object.entries(POSITIONS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
          <option value="none">ไม่ระบุตำแหน่ง</option>
        </select>
        <select aria-label="ปีเกิด" value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })} className={selectCls}>
          <option value="">ทุกปีเกิด</option>
          {years.map((y) => (
            <option key={y} value={y}>
              เกิด พ.ศ. {y + 543}
            </option>
          ))}
          <option value="none">ไม่ระบุปีเกิด</option>
        </select>
        <select aria-label="บัญชีเข้าสู่ระบบ" value={filters.account} onChange={(e) => setFilters({ ...filters, account: e.target.value })} className={selectCls}>
          <option value="">บัญชี: ทั้งหมด</option>
          <option value="yes">มีบัญชีเข้าสู่ระบบ</option>
          <option value="no">ยังไม่มีบัญชี</option>
        </select>
        <select aria-label="สถานะ" value={filters.flag} onChange={(e) => setFilters({ ...filters, flag: e.target.value })} className={selectCls}>
          <option value="">สถานะ: ทั้งหมด</option>
          {Object.entries(FLAG_FILTERS).map(([k, f]) => (
            <option key={k} value={k}>
              {f.label}
            </option>
          ))}
          {boolSources.length > 0 && (
            <optgroup label="ข้อมูลจาก Airtable">
              {boolSources.map((s) => (
                <option key={s.key} value={`src.${s.key}`}>
                  {s.label}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilters(NO_FILTERS);
            }}
            className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2.5 text-sm text-tid-muted hover:bg-tid-hover hover:text-tid-text"
          >
            <X className="h-4 w-4" /> ล้างตัวกรอง
          </button>
        )}
      </div>

      {/* แถบเมื่อเลือกแถว / จำนวน */}
      <div className="flex min-h-10 flex-wrap items-center gap-2 text-sm">
        {selectedRows.length > 0 ? (
          <>
            <span className="font-semibold">เลือก {selectedRows.length.toLocaleString()} คน</span>
            <button type="button" onClick={() => setDialog("bulk")} className={`${T.btn2} !min-h-9`}>
              <Pencil className="h-4 w-4" /> แก้ไขพร้อมกัน
            </button>
            <button
              type="button"
              onClick={() => setDialog("merge")}
              disabled={selectedRows.length < 2 || selectedRows.length > 8}
              title={selectedRows.length < 2 ? "เลือกอย่างน้อย 2 แถวที่เป็นคนเดียวกัน" : undefined}
              className={`${T.btn2} !min-h-9`}
            >
              <Merge className="h-4 w-4" /> รวมเป็นคนเดียว
            </button>
            <button type="button" onClick={exportCsv} className={`${T.btn2} !min-h-9`}>
              <Download className="h-4 w-4" /> ส่งออกที่เลือก
            </button>
            <button type="button" onClick={() => setDialog("delete")} className={`${T.btnDanger} !min-h-9`}>
              <Trash2 className="h-4 w-4" /> ลบ
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-tid-muted hover:bg-tid-hover hover:text-tid-text">
              <X className="h-4 w-4" /> ยกเลิกเลือก
            </button>
          </>
        ) : (
          <span className="text-tid-muted">
            {filtered ? `พบ ${view.length.toLocaleString()} จาก ${data.length.toLocaleString()} คน` : `ทั้งหมด ${data.length.toLocaleString()} คน`}
            {sort && ` · เรียงตาม${allCols.find((c) => c.key === sort.key)?.label ?? ""}`}
          </span>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {undoCount > 0 && (
            <button type="button" onClick={() => void doUndo()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-tid-muted hover:bg-tid-hover hover:text-tid-text">
              <Undo2 className="h-4 w-4" /> ย้อนกลับการแก้ล่าสุด
            </button>
          )}
          <button type="button" onClick={() => setDialog("cols")} className={`${T.btn2} !min-h-9`}>
            <Columns3 className="h-4 w-4" /> คอลัมน์
          </button>
          {!selectedRows.length && (
            <button type="button" onClick={exportCsv} className={`${T.btn2} !min-h-9`}>
              <Download className="h-4 w-4" /> ส่งออก CSV
            </button>
          )}
        </div>
      </div>

      {msg && (
        <p
          role="status"
          className={`flex items-start justify-between gap-3 rounded-lg px-3 py-2 text-sm ${msg.tone === "error" ? "bg-tid-red-soft text-tid-red" : "bg-tid-green-soft text-tid-green"}`}
        >
          <span>{msg.text}</span>
          <button type="button" onClick={() => setMsg(null)} aria-label="ปิดข้อความ" className="-my-1 rounded p-1 hover:bg-black/5">
            <X className="h-4 w-4" />
          </button>
        </p>
      )}

      {/* ตาราง */}
      <div
        ref={box}
        role="grid"
        aria-label="ฐานข้อมูลนักกีฬา"
        aria-rowcount={view.length + 1}
        aria-colcount={cols.length + 1}
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKey}
        onPaste={(e) => {
          if (editing || e.target !== e.currentTarget) return;
          e.preventDefault();
          void paste(e.clipboardData.getData("text/plain"));
        }}
        className="relative h-[calc(100dvh-17rem)] min-h-[26rem] overflow-auto rounded-xl border border-tid-line bg-tid-card outline-none focus-visible:ring-2 focus-visible:ring-tid-gold-ink/40"
      >
        <div style={{ width: totalW, height: HEAD_H + view.length * ROW_H }}>
          {/* หัวตาราง */}
          <div role="row" aria-rowindex={1} className="sticky top-0 z-20 flex border-b border-tid-line-mid bg-tid-raised" style={{ height: HEAD_H, width: totalW }}>
            <div role="columnheader" className="sticky left-0 z-30 flex flex-none items-center gap-2 border-r border-tid-line bg-tid-raised px-3" style={{ width: SEL_W }}>
              <input
                type="checkbox"
                aria-label="เลือกทุกแถวที่แสดง"
                className={T.check}
                checked={allInView}
                ref={(el) => {
                  if (el) el.indeterminate = !allInView && view.some((r) => liveSelected.has(r.id));
                }}
                onChange={() => setSelected(allInView ? new Set() : new Set(view.map((r) => r.id)))}
              />
            </div>
            {cols.map((c) => {
              const left = stickyLeft(c.key);
              const dir = sort?.key === c.key ? sort.dir : 0;
              return (
                <div
                  key={c.key}
                  role="columnheader"
                  aria-sort={dir === 1 ? "ascending" : dir === -1 ? "descending" : "none"}
                  className={`flex flex-none items-stretch border-r border-tid-line bg-tid-raised ${left != null ? (c.key === "lastName" ? "z-30 md:sticky" : "sticky z-30") : ""}`}
                  style={{ width: c.width, left: left ?? undefined }}
                >
                  <button
                    type="button"
                    onClick={() => setSort(dir === 0 ? { key: c.key, dir: 1 } : dir === 1 ? { key: c.key, dir: -1 } : null)}
                    title={editable(c) ? `${c.label} · คลิกเพื่อเรียง` : `${c.label} (แก้ไม่ได้) · คลิกเพื่อเรียง`}
                    className={`flex min-w-0 flex-1 items-center gap-1 px-2.5 text-left text-xs font-semibold hover:bg-tid-raised-hover text-tid-text-3 ${c.align === "right" ? "justify-end" : c.align === "center" ? "justify-center" : ""}`}
                  >
                    <span className="truncate">{c.label}</span>
                    {dir === 1 && <ArrowUp className="h-3.5 w-3.5 flex-none text-tid-gold-ink" />}
                    {dir === -1 && <ArrowDown className="h-3.5 w-3.5 flex-none text-tid-gold-ink" />}
                  </button>
                </div>
              );
            })}
          </div>

          {/* แถว (เฉพาะที่มองเห็น) */}
          <div style={{ height: first * ROW_H }} />
          {view.slice(first, last).map((r, k) => {
            const i = first + k;
            const sel = liveSelected.has(r.id);
            const rowBg = sel ? "bg-tid-gold-wash" : "bg-tid-card";
            return (
              <div key={r.id} role="row" aria-rowindex={i + 2} aria-selected={sel} className={`group flex ${rowBg}`} style={{ height: ROW_H, width: totalW }}>
                <div
                  role="gridcell"
                  className={`sticky left-0 z-10 flex flex-none items-center gap-1.5 border-b border-r border-tid-line-soft px-3 ${rowBg} group-hover:bg-tid-hover`}
                  style={{ width: SEL_W }}
                >
                  <input
                    type="checkbox"
                    aria-label={`เลือก ${r.firstName} ${r.lastName}`}
                    className={T.check}
                    checked={sel}
                    onChange={() => {}}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleRow(i, e.shiftKey);
                    }}
                  />
                  <Link href={`/talent-id/manage/players/${r.code}`} title="เปิดแฟ้มนักกีฬา" aria-label={`เปิดแฟ้ม ${r.code}`} className="rounded p-1 text-tid-faint hover:bg-tid-raised hover:text-tid-text">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {cols.map((c, j) => {
                  const left = stickyLeft(c.key);
                  const isActive = active?.id === r.id && active.key === c.key;
                  const isEditing = editing?.id === r.id && editing.key === c.key;
                  const busyCell = saving.has(cellKey(r.id, c.key));
                  const text = c.show(r);
                  return (
                    <div
                      key={c.key}
                      role="gridcell"
                      data-col={c.key}
                      aria-colindex={j + 2}
                      aria-selected={isActive}
                      aria-readonly={!editable(c)}
                      onMouseDown={(e) => {
                        if (isEditing) return;
                        e.preventDefault();
                        if (editing) void commit();
                        setActive({ id: r.id, key: c.key });
                        box.current?.focus({ preventScroll: true });
                      }}
                      onDoubleClick={() => c.src !== "bool" && startEdit()}
                      className={`relative flex flex-none items-center border-b border-r border-tid-line-soft px-2.5 text-[13px] ${rowBg} group-hover:bg-tid-hover ${left != null ? (c.key === "lastName" ? "z-10 md:sticky" : "sticky z-10") : ""} ${c.align === "right" ? "justify-end tabular-nums" : c.align === "center" ? "justify-center" : ""} ${busyCell ? "opacity-50" : ""}`}
                      style={{ width: c.width, left: left ?? undefined }}
                    >
                      {c.key === "firstName" && (
                        <button
                          type="button"
                          tabIndex={-1}
                          title={r.photo ? "ดู / เปลี่ยนรูป" : "อัปโหลดรูป"}
                          aria-label={`${r.photo ? "เปลี่ยนรูป" : "อัปโหลดรูป"} ${r.firstName} ${r.lastName}`}
                          onMouseDown={(e) => e.stopPropagation()}
                          onDoubleClick={(e) => e.stopPropagation()}
                          onClick={() => setPhotoOf(r.id)}
                          className="mr-2 grid h-7 w-7 flex-none place-items-center overflow-hidden rounded-full bg-tid-raised text-tid-muted hover:text-tid-text hover:ring-2 hover:ring-tid-gold-ink"
                        >
                          {r.photo ? <Thumb width={32} height={32} decoding="async" src={r.photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Camera className="h-3.5 w-3.5" />}
                        </button>
                      )}
                      {c.key === "login" && r.login ? (
                        <span className="rounded-full bg-tid-green-soft px-2 py-0.5 text-xs font-medium text-tid-green">มีบัญชี</span>
                      ) : c.key === "notes" && r.notes.length ? (
                        <span title={r.notes.join("\n")} className="cursor-help rounded-full bg-tid-gold-soft px-2 py-0.5 text-xs font-medium text-tid-gold-ink">
                          {text}
                        </span>
                      ) : c.src === "bool" ? (
                        <input
                          type="checkbox"
                          tabIndex={-1}
                          aria-label={`${c.label} ${r.firstName} ${r.lastName}`}
                          className={T.check}
                          checked={c.value(r) === true}
                          onChange={() => void save(r, c, c.value(r) === true ? "" : "1")}
                        />
                      ) : c.src === "link" && text ? (
                        <a href={text} target="_blank" rel="noreferrer" className="truncate text-tid-gold-ink underline underline-offset-2" onMouseDown={(e) => e.stopPropagation()}>
                          เปิดวิดีโอ
                        </a>
                      ) : (
                        <span className={`truncate ${c.key === "code" ? "font-mono text-xs text-tid-text-3" : ""}`}>{text}</span>
                      )}
                      {isActive && !isEditing && <span className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-tid-gold-ink" />}
                      {isEditing && editingCol && editingCol.key !== "position2" && (
                        <CellEditor
                          col={editingCol}
                          hints={
                            editingCol.src === "text"
                              ? [...new Set(data.map((x) => editingCol.show(x)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "th", { numeric: true })).slice(0, 60)
                              : undefined
                          }
                          draft={editing.draft}
                          onDraft={(draft) => setEditing({ ...editing, draft })}
                          onCommit={(dr, dc, value) => void commit(dr == null ? undefined : [dr, dc ?? 0], value)}
                          onCancel={() => {
                            setEditing(null);
                            box.current?.focus({ preventScroll: true });
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
        {!view.length && <p className="absolute inset-x-0 top-24 text-center text-sm text-tid-muted">ไม่พบนักกีฬาตามที่ค้นหา</p>}
      </div>
      <p className="text-xs leading-relaxed text-tid-dim">
        กดวงกลมหน้าชื่อเพื่อใส่รูป · คลิกช่องแล้วพิมพ์ทับ หรือดับเบิลคลิกเพื่อแก้ · Enter บันทึก · Esc ยกเลิก · ลูกศร/Tab เลื่อนช่อง · Delete ลบค่า · Ctrl+C / Ctrl+V คัดลอก/วาง (วางจาก Excel ได้หลายช่อง) · Ctrl+Z ย้อนกลับ · Shift+คลิกช่องติ๊กเพื่อเลือกเป็นช่วง
      </p>

      {/* หน้าต่าง */}
      <GridDialog open={!!photoRow} onClose={() => setPhotoOf(null)} title={photoRow ? `รูปของ ${photoRow.firstName} ${photoRow.lastName}` : "รูปนักกีฬา"}>
        {photoRow && <PhotoPanel key={photoRow.id} row={photoRow} onSaved={(row) => setPatch((p) => ({ ...p, [row.id]: { ...(p[row.id] ?? row), photo: row.photo } }))} />}
      </GridDialog>
      <GridDialog open={dialog === "cols"} onClose={() => setDialog(null)} title="แสดง / ซ่อนคอลัมน์">
        <ColumnPicker cols={allCols} visible={visibleKeys} onChange={(keys) => setVisibleKeys(() => keys)} defaults={defaultVisible} />
      </GridDialog>
      <GridDialog open={editing?.key === "position2"} onClose={() => setEditing(null)} title="ตำแหน่งรอง (เลือกได้หลายตำแหน่ง)">
        {editing?.key === "position2" && (
          <div className="space-y-4">
            <div className="grid gap-x-4 sm:grid-cols-2">
              {Object.entries(POSITIONS)
                .filter(([k]) => k !== data.find((r) => r.id === editing.id)?.position)
                .map(([k, v]) => {
                  const on = posList(editing.draft);
                  return (
                    <label key={k} className="flex min-h-10 items-center gap-2.5 text-sm">
                      <input
                        type="checkbox"
                        className={T.check}
                        checked={on.includes(k)}
                        onChange={() => setEditing({ ...editing, draft: (on.includes(k) ? on.filter((x) => x !== k) : [...on, k]).join(",") })}
                      />
                      {v}
                    </label>
                  );
                })}
            </div>
            <button type="button" className={T.btn} onClick={() => void commit()}>
              บันทึก
            </button>
          </div>
        )}
      </GridDialog>
      <GridDialog open={dialog === "bulk"} onClose={() => setDialog(null)} title={`แก้ไขพร้อมกัน ${selectedRows.length} คน`}>
        <BulkEdit
          sources={sources}
          count={selectedRows.length}
          busy={busy}
          onApply={(f, v) =>
            runBulk(() =>
              bulkUpdatePlayers(
                selectedRows.map((r) => r.id),
                f,
                v,
              ),
            )
          }
        />
      </GridDialog>
      <GridDialog open={dialog === "merge"} onClose={() => setDialog(null)} title="รวมเป็นคนเดียว" wide>
        {dialog === "merge" && <MergePanel players={selectedRows} busy={busy} onMerge={(keep, drops) => runBulk(() => mergePlayerRows(keep, drops))} />}
      </GridDialog>
      <GridDialog open={dialog === "delete"} onClose={() => setDialog(null)} title={`ลบนักกีฬา ${selectedRows.length} คน`}>
        <DeleteConfirm rows={selectedRows} busy={busy} onCancel={() => setDialog(null)} onDelete={() => runBulk(() => deletePlayerRows(selectedRows.map((r) => r.id)))} />
      </GridDialog>
    </div>
  );
}

// ช่องแก้ไขที่ลอยทับช่องในตาราง
function CellEditor({
  col,
  hints,
  draft,
  onDraft,
  onCommit,
  onCancel,
}: {
  col: Col;
  /** ค่าที่เคยใช้ในคอลัมน์นี้ (เลือกแทนการพิมพ์ได้) */
  hints?: string[];
  draft: string;
  onDraft: (v: string) => void;
  onCommit: (dr?: number, dc?: number, value?: string) => void;
  onCancel: () => void;
}) {
  const def = col.field ? PLAYER_FIELDS[col.field] : null;
  const cls = "absolute inset-0 z-20 w-full min-w-0 border-0 bg-tid-field px-2.5 text-[13px] text-tid-text outline-none ring-2 ring-inset ring-tid-gold-ink";
  if (def?.kind === "select") {
    const options = (def as { options: Record<string, string> }).options;
    return (
      <select
        autoFocus
        value={draft}
        aria-label={col.label}
        // บันทึกทันทีที่เลือก
        onChange={(e) => onCommit(undefined, undefined, e.target.value)}
        onBlur={onCancel}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
          if (e.key === "Enter") onCommit(1);
        }}
        className={cls}
      >
        {!("required" in def && def.required) && <option value="">—</option>}
        {Object.entries(options).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    );
  }
  const listId = hints?.length ? "tid-grid-hints" : undefined;
  return (
    <>
      <input
        list={listId}
        autoFocus
        value={draft}
        aria-label={col.label}
        inputMode={def?.kind === "number" || def?.kind === "year" || def?.kind === "nid" || col.src === "number" ? (col.src === "number" ? "decimal" : "numeric") : undefined}
        placeholder={def?.kind === "date" ? "วว/ดด/ปปปป" : def?.kind === "year" ? "พ.ศ." : col.src === "link" ? "https://" : undefined}
        onChange={(e) => onDraft(e.target.value)}
        onFocus={(e) => {
          const el = e.currentTarget;
          el.setSelectionRange(el.value.length, el.value.length);
        }}
        onBlur={() => onCommit()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onCommit(e.shiftKey ? -1 : 1, 0);
          } else if (e.key === "Tab") {
            e.preventDefault();
            onCommit(0, e.shiftKey ? -1 : 1);
          } else if (e.key === "Escape") {
            e.preventDefault();
            onCancel();
          }
        }}
        className={cls}
      />
      {listId && (
        <datalist id={listId}>
          {hints!.map((h) => (
            <option key={h} value={h} />
          ))}
        </datalist>
      )}
    </>
  );
}

function ColumnPicker({ cols, visible, onChange, defaults }: { cols: Col[]; visible: string[]; onChange: (keys: string[]) => void; defaults: string[] }) {
  const set = new Set(visible);
  const toggle = (k: string) => onChange(set.has(k) ? visible.filter((x) => x !== k) : [...visible, k]);
  return (
    <div className="space-y-4">
      {(Object.keys(GROUPS) as Group[]).map((g) => {
        const list = cols.filter((c) => c.group === g);
        if (!list.length) return null;
        return (
          <fieldset key={g}>
            <legend className="mb-1.5 text-xs font-semibold text-tid-muted">{GROUPS[g]}</legend>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {list.map((c) => {
                const fixed = c.key === "firstName" || c.key === "lastName";
                return (
                  <label key={c.key} className={`flex min-h-9 items-center gap-2.5 text-sm ${fixed ? "text-tid-faint" : ""}`}>
                    <input type="checkbox" className={T.check} checked={fixed || set.has(c.key)} disabled={fixed} onChange={() => toggle(c.key)} />
                    {c.label}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-wrap gap-2 border-t border-tid-line pt-4">
        <button type="button" className={T.btn2} onClick={() => onChange(cols.map((c) => c.key))}>
          แสดงทั้งหมด
        </button>
        <button type="button" className={T.btn2} onClick={() => onChange(defaults)}>
          กลับเป็นค่าเริ่มต้น
        </button>
      </div>
    </div>
  );
}

const BULK_FIELDS = (Object.keys(PLAYER_FIELDS) as PlayerField[]).filter((f) => "bulk" in PLAYER_FIELDS[f]);
function BulkEdit({ sources, count, busy, onApply }: { sources: SourceCol[]; count: number; busy: boolean; onApply: (field: string, value: string) => void }) {
  const [f, setF] = useState<string>(BULK_FIELDS[0]);
  const [v, setV] = useState("");
  const src = sources.find((s) => `src.${s.key}` === f);
  const def = src ?? PLAYER_FIELDS[f as PlayerField];
  const options = src?.kind === "bool" ? { "1": "ติ๊ก" } : "options" in def ? (def.options as Record<string, string>) : null;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onApply(f, v);
      }}
    >
      <label className="block">
        <span className={T.label}>ช่องที่จะแก้</span>
        <select
          value={f}
          onChange={(e) => {
            setF(e.target.value);
            setV("");
          }}
          className={T.input}
        >
          {BULK_FIELDS.map((k) => (
            <option key={k} value={k}>
              {PLAYER_FIELDS[k].label}
            </option>
          ))}
          <optgroup label="ข้อมูลจาก Airtable">
            {sources.map((s) => (
              <option key={s.key} value={`src.${s.key}`}>
                {s.label}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <label className="block">
        <span className={T.label}>ค่าใหม่ (เว้นว่าง = ลบค่าเดิมออก)</span>
        {options ? (
          <select value={v} onChange={(e) => setV(e.target.value)} className={T.input}>
            <option value="">{src ? "ไม่ติ๊ก" : "—"}</option>
            {Object.entries(options).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        ) : (
          <input value={v} onChange={(e) => setV(e.target.value)} className={T.input} />
        )}
      </label>
      <p className="text-sm text-tid-muted">
        ตั้ง{def.label}ของนักกีฬาที่เลือก {count.toLocaleString()} คนเป็นค่าเดียวกัน
        {f === "gender" ? " — คนที่เปลี่ยนเพศจะย้ายไปอยู่ในฐานข้อมูลอีกฝั่ง" : ""}
      </p>
      <button className={T.btn} disabled={busy}>
        {busy ? "กำลังบันทึก…" : `บันทึก ${count.toLocaleString()} คน`}
      </button>
    </form>
  );
}

function DeleteConfirm({ rows, busy, onCancel, onDelete }: { rows: GridRow[]; busy: boolean; onCancel: () => void; onDelete: () => void }) {
  const withLogin = rows.filter((r) => r.login).length;
  const withEvents = rows.filter((r) => r.events).length;
  return (
    <div className="space-y-4 text-sm">
      <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-tid-line p-3">
        {rows.slice(0, 50).map((r) => (
          <li key={r.id}>
            <span className="font-mono text-xs text-tid-muted">{r.code}</span> {r.firstName} {r.lastName}
          </li>
        ))}
        {rows.length > 50 && <li className="text-tid-muted">และอีก {rows.length - 50} คน</li>}
      </ul>
      <p className="leading-relaxed text-tid-text-2">
        ลบแล้วกู้คืนไม่ได้ ข้อมูลที่หายไปด้วย: บัญชีเข้าสู่ระบบ
        {withLogin ? ` (${withLogin} บัญชี)` : ""} · ประวัติอีเวนต์และคะแนนสเกาต์
        {withEvents ? ` (${withEvents} คนมีประวัติ)` : ""} · ข้อมูลเดิมจาก Airtable
        <br />
        ถ้าเป็นคนเดียวกันกับอีกแถว ใช้ &ldquo;รวมเป็นคนเดียว&rdquo; แทน ข้อมูลจะไม่หาย
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onDelete} disabled={busy} className={T.btnDanger}>
          <Trash2 className="h-4 w-4" /> {busy ? "กำลังลบ…" : `ลบ ${rows.length.toLocaleString()} คน`}
        </button>
        <button type="button" onClick={onCancel} className={T.btn2}>
          ยกเลิก
        </button>
      </div>
    </div>
  );
}
