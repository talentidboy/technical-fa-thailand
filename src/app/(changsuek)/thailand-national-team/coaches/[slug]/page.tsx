import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Trophy } from "lucide-react";
import { CoachPhoto, RecordBar } from "@/components/changsuek/CsCoach";
import { Crumbs, CsShell, FixtureRow, h, resultsOf } from "@/components/changsuek/CsUi";
import { faCoaches, faNtUpdated, faTeams } from "@/lib/fa-cms/store";
import { faMeta } from "@/lib/fa-home";
import { NT_NAME } from "@/lib/nt-labels";
import { coachHref, coachHrefOf, coachPeople } from "@/lib/nt-coaches";

// หน้าประวัติหัวหน้าผู้ฝึกสอนรายคน: ภาพ · ชื่อ · ช่วงที่คุมทีม · สถิติ · ผลงาน · (คนปัจจุบัน) ผลการแข่งขันล่าสุด · ยุคก่อนหน้า/ถัดไป
// คนที่คุมหลายช่วงรวมเป็นหน้าเดียว · รายชื่อแก้ที่หลังบ้าน /fa-admin (เปลี่ยนชื่ออังกฤษ = ที่อยู่หน้าเปลี่ยน)
export const revalidate = 3600;
export function generateStaticParams() {
  return [];
}

async function load(slug: string) {
  const list = await faCoaches();
  const people = coachPeople(list);
  return { list, people, p: people.find((x) => x.slug === slug) ?? null };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { p } = await load(slug);
  if (!p) return {};
  return faMeta({
    title: `${p.name} — หัวหน้าผู้ฝึกสอนทีมชาติไทย`,
    description: `${p.name}${p.nameEn ? ` (${p.nameEn})` : ""} หัวหน้าผู้ฝึกสอนฟุตบอลทีมชาติไทยชุดใหญ่ ยุคที่ ${p.stints.map((s) => s.era).join(", ")} · ${p.stints.map((s) => s.c.period).join(", ")}`,
    path: coachHref(p.slug),
    image: p.photo?.src ?? "/changsuek/crest.webp",
  });
}

export default async function CoachPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ list, people, p }, teams, CS_UPDATED] = await Promise.all([load(slug), faTeams(), faNtUpdated()]);
  if (!p) notFound();
  const first = p.stints[0].era;
  const last = p.stints[p.stints.length - 1].era;
  const prev = first > 1 ? list[first - 2] : null;
  const next = last < list.length ? list[last] : null;
  const men = teams.find((t) => t.key === "men");
  const results = p.current && men ? resultsOf(men).slice(0, 5) : [];
  const credit = p.photo?.credit;

  return (
    <CsShell>
      {/* ===== หัวหน้า: ภาพสี (ไม่มีอะไรทับ) + ข้อมูลด้านข้าง ===== */}
      <section className="relative isolate overflow-hidden pb-16 pt-28 sm:pb-20">
        <span aria-hidden className="absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(80%_100%_at_50%_0%,#12305A_0%,#050E1A_70%)]" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <Crumbs items={[{ href: "/thailand-national-team", label: NT_NAME }, { href: "/thailand-national-team/coaches", label: "ทำเนียบโค้ช" }, { label: p.name }]} />
          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-14">
            {/* ไม่มีภาพ = กรอบเล็กลง ไม่ปล่อยกล่องว่างใหญ่ */}
            <figure className={`w-full ${p.photo ? "mx-auto max-w-sm lg:col-span-5 lg:max-w-none" : "max-w-56 lg:col-span-3"}`}>
              <div className={`group relative overflow-hidden rounded-[2rem] bg-linear-to-b from-[#12294A] to-[#0A1829] ring-1 ring-white/10 ${p.photo ? "aspect-4/5" : "aspect-square"}`}>
                <CoachPhoto name={p.name} src={p.photo?.src ?? null} sizes="(min-width: 1024px) 30rem, 24rem" priority />
              </div>
              {credit && (
                <figcaption className="mt-3 text-xs text-white/40">
                  ภาพ: {credit.page ? <a href={credit.page} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">{credit.artist ?? credit.file}</a> : (credit.artist ?? credit.file)} · {credit.license}
                </figcaption>
              )}
            </figure>

            <div className={`${p.photo ? "lg:col-span-7" : "lg:col-span-9"} lg:pt-6`}>
              <p className={`inline-flex rounded-full px-3.5 py-1.5 text-xs font-bold ${p.current ? "bg-[#D21F3C]" : "bg-white/[0.07] text-[#E3C46B] ring-1 ring-white/10"}`}>
                {p.current ? "หัวหน้าผู้ฝึกสอนคนปัจจุบัน" : "หัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่"} · ยุคที่ {p.stints.map((s) => s.era).join(", ")}
              </p>
              <h1 className={`${h} mt-5 text-4xl font-semibold leading-tight sm:text-6xl`}>{p.name}</h1>
              {p.nameEn && <p className="mt-2 text-lg text-white/60">{p.nameEn}</p>}

              <dl className="mt-8 grid gap-x-10 gap-y-5 border-t border-white/10 pt-6 sm:grid-cols-2">
                {p.country && (
                  <div>
                    <dt className="text-xs text-white/50">สัญชาติ</dt>
                    <dd className="mt-1 font-semibold">{p.country}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-white/50">ช่วงที่คุมทีม{p.stints.length > 1 && ` (${p.stints.length} ช่วง)`}</dt>
                  {p.stints.map((s) => (
                    <dd key={s.era} className="mt-1 font-semibold">
                      {s.c.period}
                    </dd>
                  ))}
                </div>
              </dl>

              {p.record ? (
                <div className="mt-8">
                  <dl className="grid grid-cols-5 divide-x divide-white/10 border-y border-white/10">
                    {[
                      ["แข่ง", p.record.p, ""],
                      ["ชนะ", p.record.w, "text-emerald-400"],
                      ["เสมอ", p.record.d, ""],
                      ["แพ้", p.record.l, "text-[#FF5A6E]"],
                      ["อัตราชนะ", `${p.record.pct}%`, "text-[#E3C46B]"],
                    ].map(([k, v, c]) => (
                      <div key={k} className="flex flex-col-reverse px-3 py-4 first:pl-0 sm:px-5">
                        <dt className="mt-1.5 text-xs text-white/55">{k}</dt>
                        <dd className={`${h} text-2xl font-semibold leading-none sm:text-4xl ${c}`}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <RecordBar r={p.record} className="mt-4" />
                </div>
              ) : (
                <p className="mt-8 rounded-2xl bg-white/[0.04] px-5 py-4 text-sm leading-relaxed text-white/60 ring-1 ring-white/10">ยุคนี้ไม่มีบันทึกสถิติการแข่งขันในแหล่งข้อมูลต้นฉบับ</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6">
        {/* ===== ผลงาน ===== */}
        {p.honours.length > 0 && (
          <section>
            <h2 className={`${h} text-2xl font-semibold sm:text-3xl`}>ผลงานกับทีมชาติไทย</h2>
            <ul className="mt-6 grid border-t border-white/10 sm:grid-cols-2 sm:gap-x-10">
              {p.honours.map((x) => (
                <li key={x} className="flex items-start gap-3 border-b border-white/10 py-4 leading-relaxed text-white/85">
                  <Trophy className="mt-1 h-4 w-4 flex-none text-[#E3C46B]" aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ===== คุมหลายช่วง: สถิติแยกช่วง ===== */}
        {p.stints.length > 1 && (
          <section>
            <h2 className={`${h} text-2xl font-semibold sm:text-3xl`}>แต่ละช่วงที่คุมทีม</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {p.stints.map(({ era, c }) => (
                <li key={era} className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10">
                  <p className="text-xs font-medium text-[#CDBB7E]">ยุคที่ {era}</p>
                  <p className="mt-1 font-semibold">{c.period}</p>
                  {c.p ? (
                    <>
                      <RecordBar r={{ p: c.p, w: c.w ?? 0, d: c.d ?? 0, l: c.l ?? 0 }} className="mt-3" />
                      <p className="mt-2 text-sm text-white/65">
                        {c.p} นัด · ชนะ {c.w ?? 0} · เสมอ {c.d ?? 0} · แพ้ {c.l ?? 0}
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-white/50">ไม่มีบันทึกสถิติ</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ===== คนปัจจุบัน: ผลการแข่งขันล่าสุดของชุดใหญ่ ===== */}
        {results.length > 0 && (
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className={`${h} text-2xl font-semibold sm:text-3xl`}>ผลการแข่งขันล่าสุดของชุดใหญ่</h2>
              <Link href="/thailand-national-team/matches" className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white hover:text-[#050E1A]">
                โปรแกรม-ผลทั้งหมด <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <ul className="mt-6 space-y-3">
              {results.map((f, i) => (
                <FixtureRow key={i} f={f} />
              ))}
            </ul>
          </section>
        )}

        {/* ===== ยุคก่อนหน้า / ถัดไป ===== */}
        {(prev || next) && (
          <nav aria-label="ยุคก่อนหน้าและถัดไป" className="grid gap-4 border-t border-white/10 pt-10 sm:grid-cols-2">
            {prev ? (
              <Link href={coachHrefOf(people, prev)} className="group flex items-center gap-4 rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10 transition-colors hover:bg-white/[0.08]">
                <ArrowLeft className="h-5 w-5 flex-none text-white/50 transition-transform group-hover:-translate-x-1" />
                <span className="min-w-0">
                  <span className="block text-xs text-[#CDBB7E]">ยุคก่อนหน้า · ยุคที่ {first - 1}</span>
                  <span className="mt-1 block truncate font-semibold">{prev.name}</span>
                  <span className="block truncate text-sm text-white/50">{prev.period}</span>
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={coachHrefOf(people, next)} className="group flex items-center justify-end gap-4 rounded-2xl bg-white/[0.04] p-5 text-right ring-1 ring-white/10 transition-colors hover:bg-white/[0.08]">
                <span className="min-w-0">
                  <span className="block text-xs text-[#CDBB7E]">ยุคถัดไป · ยุคที่ {last + 1}</span>
                  <span className="mt-1 block truncate font-semibold">{next.name}</span>
                  <span className="block truncate text-sm text-white/50">{next.period}</span>
                </span>
                <ArrowRight className="h-5 w-5 flex-none text-white/50 transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </nav>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/thailand-national-team/coaches" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#D21F3C] px-6 text-sm font-semibold transition-colors hover:bg-[#B5172F]">
            <ArrowLeft className="h-4 w-4" /> ทำเนียบหัวหน้าผู้ฝึกสอนทั้งหมด
          </Link>
          <p className="text-xs leading-relaxed text-white/45">ข้อมูล ณ {CS_UPDATED} · ช่วงเวลา สถิติ และผลงานอ้างอิง Wikipedia ภาษาไทย</p>
        </div>
      </div>
    </CsShell>
  );
}
