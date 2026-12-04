import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ON_LIST, GENDERS, be, bibText, fullName, posLabel, sessionLabel, thDate } from "@/lib/talent-id/constants";
import { PrintButton } from "@/components/talent-id/ClientBits";
import { tf } from "@/components/talent-id/TidUi";

// เอกสารพิมพ์ของวันงาน (A4): sheets = ใบรายชื่อแต่ละทีม · slips = ใบแจ้งทีม/เบอร์/ตำแหน่งรายคน (8 ใบต่อหน้า ตัดแจก) · scout = ใบให้คะแนนสเกาต์
const DOCS = { sheets: "ใบรายชื่อแต่ละทีม", slips: "ใบแจ้งทีม / เบอร์ รายคน", scout: "ใบให้คะแนนสเกาต์" } as const;

export default async function PrintPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ doc?: string }> }) {
  const id = Number((await params).id);
  const docKey = (await searchParams).doc;
  const doc = (docKey && docKey in DOCS ? docKey : "sheets") as keyof typeof DOCS;
  const ev = Number.isInteger(id) ? await prisma.talentEvent.findUnique({ where: { id } }) : null;
  if (!ev) notFound();
  const entries = await prisma.talentEntry.findMany({
    where: { eventId: id, status: { in: ON_LIST } },
    include: { player: true },
    orderBy: [{ team: "asc" }, { shirtNo: "asc" }, { id: "asc" }],
  });
  const teams = [...new Set(entries.map((e) => e.team ?? 0))].sort((a, b) => (a || 99) - (b || 99));
  const head = `${ev.name} · ${GENDERS[ev.gender as "M" | "F"]} ${ev.ageGroup}`;
  const when = `${thDate(ev.eventDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${sessionLabel(ev.session)}${ev.venue ? ` · ${ev.venue}` : ""}`;

  return (
    <div className="print:m-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/talent-id/manage/teams?event=${id}`} className="inline-flex items-center gap-1.5 text-xs text-[#9aa2a7] hover:text-[#f2c62e]">
          <ArrowLeft className="h-4 w-4" /> กลับไปจัดทีม
        </Link>
        <div className="flex flex-wrap gap-2">
          {Object.entries(DOCS).map(([k, v]) => (
            <Link key={k} href={`?doc=${k}`} className={`rounded-lg px-3 py-2 text-sm font-semibold ${k === doc ? "border border-[#74601e] bg-[#3a321a] text-[#f2c62e]" : "border border-[#343a3e] bg-[#1a1e20] text-[#b7bec1] hover:text-[#f5f5f1]"}`}>
              {v}
            </Link>
          ))}
          <PrintButton label="พิมพ์" className="inline-flex min-h-10 items-center gap-2 rounded-[9px] bg-[#f2c62e] px-4 text-sm font-extrabold text-[#171717] hover:bg-[#ffda4e]" />
        </div>
      </div>
      {!entries.length && <p className="text-sm text-[#9aa2a7]">ยังไม่มีผู้มีสิทธิ์ในอีเวนต์นี้</p>}

      {/* กระดาษ (หน้าจอแสดงเป็นแผ่นขาว · พิมพ์เต็มหน้า) */}
      <div className="space-y-6 text-black print:space-y-0 [&_.sheet]:bg-white [&_.sheet]:p-8 [&_.sheet]:shadow-xl print:[&_.sheet]:p-0 print:[&_.sheet]:shadow-none">
        {doc === "sheets" &&
          teams.map((t) => {
            const list = entries.filter((e) => (e.team ?? 0) === t);
            return (
              <section key={t} className="sheet mx-auto max-w-[210mm] break-after-page">
                <Header title={t ? `ทีม ${t}` : "ยังไม่ได้จัดทีม"} head={head} when={when} sub={`${list.length} คน`} />
                <table className="mt-4 w-full border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-neutral-100">
                      {["เบอร์", "เลข 3 หลัก", "ชื่อ - นามสกุล", "ตำแหน่ง", "ปีเกิด", "สโมสร / โรงเรียน", "มาถึง", "หมายเหตุ"].map((h) => (
                        <th key={h} className="border border-neutral-400 px-2 py-1.5 text-left font-bold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((e) => (
                      <tr key={e.id}>
                        <td className={`${tf} border border-neutral-400 px-2 py-2 text-center text-base font-bold`}>{e.shirtNo ?? ""}</td>
                        <td className={`${tf} border border-neutral-400 px-2 py-2 text-center text-base font-bold`}>{bibText(e.bib)}</td>
                        <td className="border border-neutral-400 px-2 py-2 font-semibold">
                          {fullName(e.player)}
                          <span className="block text-[10px] font-normal text-neutral-500">{e.player.code}</span>
                        </td>
                        <td className="border border-neutral-400 px-2 py-2">{posLabel(e.dayPosition ?? e.player.position)}</td>
                        <td className="border border-neutral-400 px-2 py-2">{be(e.player.birthYear) ?? ""}</td>
                        <td className="border border-neutral-400 px-2 py-2">{[e.player.club, e.player.school].filter(Boolean).join(" / ")}</td>
                        <td className="w-12 border border-neutral-400 px-2 py-2" />
                        <td className="w-28 border border-neutral-400 px-2 py-2" />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            );
          })}

        {doc === "slips" && (
          <section className="sheet mx-auto max-w-[210mm]">
            <div className="grid grid-cols-2 gap-3">
              {entries.map((e) => (
                <div key={e.id} className="break-inside-avoid rounded-lg border-2 border-dashed border-neutral-400 p-4">
                  <p className={`${tf} text-[10px] font-bold tracking-[0.2em] text-neutral-500`}>TALENT ID · ใบแจ้งทีม</p>
                  <p className="mt-0.5 truncate text-[11px] text-neutral-600">{head}</p>
                  <p className="mt-2 text-base font-bold leading-tight">{fullName(e.player)}</p>
                  <p className="text-[11px] text-neutral-600">
                    {e.player.code} · เกิด {be(e.player.birthYear) ?? "—"}
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    {[
                      ["ทีม", e.team ?? "—"],
                      ["เบอร์", e.shirtNo ?? "—"],
                      ["เลข 3 หลัก", bibText(e.bib)],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-md bg-neutral-100 py-1.5">
                        <p className="text-[10px] text-neutral-500">{k}</p>
                        <p className={`${tf} text-2xl font-bold leading-none`}>{v}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[12px]">
                    ตำแหน่ง: <b>{posLabel(e.dayPosition ?? e.player.position)}</b>
                  </p>
                  <p className="mt-1 text-[10px] text-neutral-500">{when}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {doc === "scout" &&
          teams.map((t) => {
            const list = entries.filter((e) => (e.team ?? 0) === t);
            return (
              <section key={t} className="sheet mx-auto max-w-[210mm] break-after-page">
                <Header title={`ใบให้คะแนนสเกาต์ · ${t ? `ทีม ${t}` : "ไม่ระบุทีม"}`} head={head} when={when} sub="ชื่อสเกาต์ ........................................" />
                <table className="mt-4 w-full border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-neutral-100">
                      {["เลข 3 หลัก", "ชื่อ", "ตำแหน่ง", "A", "B", "C", "D", "★", "บันทึก"].map((h) => (
                        <th key={h} className="border border-neutral-400 px-2 py-1.5 text-left font-bold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((e) => (
                      <tr key={e.id}>
                        <td className={`${tf} border border-neutral-400 px-2 py-2.5 text-center text-lg font-bold`}>{bibText(e.bib)}</td>
                        <td className="border border-neutral-400 px-2 py-2.5">{fullName(e.player)}</td>
                        <td className="border border-neutral-400 px-2 py-2.5">{posLabel(e.dayPosition ?? e.player.position)}</td>
                        {[0, 1, 2, 3, 4].map((k) => (
                          <td key={k} className="w-8 border border-neutral-400" />
                        ))}
                        <td className="w-48 border border-neutral-400" />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            );
          })}
      </div>
    </div>
  );
}

function Header({ title, head, when, sub }: { title: string; head: string; when: string; sub: string }) {
  return (
    <header className="flex items-end justify-between gap-4 border-b-2 border-black pb-3">
      <div>
        <p className={`${tf} text-[11px] font-bold tracking-[0.25em] text-neutral-500`}>FA THAILAND · TALENT ID</p>
        <h1 className={`${tf} text-2xl font-bold`}>{title}</h1>
        <p className="text-[12px]">{head}</p>
        <p className="text-[11px] text-neutral-600">{when}</p>
      </div>
      <p className="text-[12px] text-neutral-600">{sub}</p>
    </header>
  );
}
