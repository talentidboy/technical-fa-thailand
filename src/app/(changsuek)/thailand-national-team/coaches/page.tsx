import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { CsPageHead } from "@/components/changsuek/CsPageHead";
import { CoachPhoto, RecordBar } from "@/components/changsuek/CsCoach";
import { CsShell, h } from "@/components/changsuek/CsUi";
import fx from "@/components/changsuek/cs.module.css";
import type { CsCoach } from "@/lib/changsuek";
import { faCoaches, faNtUpdated } from "@/lib/fa-cms/store";
import { faMeta } from "@/lib/fa-home";
import { NT_NAME } from "@/lib/nt-labels";
import { coachHref, coachHrefOf, coachPeople, startYear } from "@/lib/nt-coaches";

export const revalidate = 3600;

export async function generateMetadata() {
  const coaches = await faCoaches();
  return faMeta({
    title: "ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทย — ฟุตบอลทีมชาติไทย",
    description: `หัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่ทุกยุค ตั้งแต่ พ.ศ. 2499 จนถึงปัจจุบัน ${coaches.length} ยุค พร้อมภาพ สถิติ และผลงาน`,
    path: "/thailand-national-team/coaches",
    image: "/changsuek/crest.webp",
  });
}

// การ์ดโค้ชหนึ่งยุค: ภาพสีอยู่บน ข้อความอยู่ใต้ภาพ · ทั้งใบกดเข้าหน้าประวัติของคนนั้น
function CoachTile({ c, era, href }: { c: CsCoach; era: number; href: string }) {
  return (
    <Link href={href} className="group block">
      <span className="relative block aspect-4/5 overflow-hidden rounded-2xl bg-linear-to-b from-[#12294A] to-[#0A1829] ring-1 ring-white/10 transition-[box-shadow] duration-300 group-hover:ring-2 group-hover:ring-[#D21F3C]/70">
        <CoachPhoto name={c.name} src={c.photo?.src ?? null} sizes="(min-width: 1280px) 16rem, (min-width: 640px) 30vw, 50vw" />
      </span>
      <span className="mt-3 block text-xs font-medium text-[#CDBB7E]">
        ยุคที่ {era}
        {c.country && ` · ${c.country}`}
      </span>
      <span className={`${h} mt-1 block text-base font-semibold leading-snug transition-colors group-hover:text-[#E3C46B] sm:text-lg`}>{c.name}</span>
      <span className="mt-1 block text-sm leading-snug text-white/55">{c.period}</span>
      {c.p ? (
        <>
          <RecordBar r={{ p: c.p, w: c.w ?? 0, d: c.d ?? 0, l: c.l ?? 0 }} className="mt-3" />
          <span className="mt-2 block text-sm text-white/65">
            {c.p} นัด{c.pct != null && <> · ชนะ {c.pct}%</>}
          </span>
        </>
      ) : null}
      <span className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-white/80 group-hover:text-white">
        ดูประวัติ <ArrowRight className={`h-4 w-4 transition-transform duration-300 ${fx.ease} group-hover:translate-x-1`} />
      </span>
    </Link>
  );
}

// ทำเนียบหัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่: คนปัจจุบัน (การ์ดใหญ่) · ทุกยุคแยกตามทศวรรษ · กดการ์ดเข้าหน้าประวัติรายคน
// รายชื่อแก้ได้ที่หลังบ้านเว็บ FA Thailand (/fa-admin/content/coaches) — คนสุดท้ายของรายการ = คนปัจจุบัน
export default async function CoachesPage() {
  const [CS_COACHES, CS_UPDATED] = await Promise.all([faCoaches(), faNtUpdated()]);
  const people = coachPeople(CS_COACHES);
  const nowCoach = CS_COACHES[CS_COACHES.length - 1];
  const now = people.find((p) => p.name === nowCoach.name)!;
  const eras = CS_COACHES.map((c, i) => ({ c, era: i + 1 })).slice(0, -1);
  const decades = [...new Set(eras.map(({ c }) => Math.floor(startYear(c) / 10) * 10))].sort((a, b) => b - a);
  const thai = people.filter((p) => p.country === "ไทย").length;
  const nations = new Set(people.map((p) => p.country).filter((x) => x && x !== "ไทย")).size;

  return (
    <CsShell>
      <CsPageHead
        crumb="ทำเนียบโค้ช"
        eyebrow="Head Coaches since 1956"
        title="ทำเนียบหัวหน้าผู้ฝึกสอน"
        sub={`หัวหน้าผู้ฝึกสอนทีมชาติไทยชุดใหญ่ ${CS_COACHES.length} ยุค ตั้งแต่ พ.ศ. 2499 · โค้ชชาวไทย ${thai} คน · ต่างชาติ ${people.length - thai} คน จาก ${nations} ประเทศ — แตะที่การ์ดเพื่อดูประวัติและผลงานของแต่ละคน`}
        crumbs={[{ href: "/thailand-national-team", label: NT_NAME }, { label: "ทำเนียบโค้ช" }]}
      />

      <div className="mx-auto max-w-7xl space-y-24 px-4 sm:px-6">
        {/* ===== คนปัจจุบัน ===== */}
        <Link href={coachHref(now.slug)} className="group grid overflow-hidden rounded-[2rem] bg-linear-to-br from-[#0F2440] to-[#0A1829] ring-1 ring-white/10 transition-[box-shadow] duration-300 hover:ring-2 hover:ring-[#D21F3C]/60 lg:grid-cols-12">
          <span className="relative block aspect-4/5 overflow-hidden sm:aspect-4/3 lg:col-span-5 lg:aspect-auto lg:min-h-[32rem]">
            <CoachPhoto name={now.name} src={now.photo?.src ?? null} sizes="(min-width: 1024px) 32rem, 100vw" priority />
          </span>
          <span className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-12">
            <span className="inline-flex self-start rounded-full bg-[#D21F3C] px-3.5 py-1.5 text-xs font-bold">หัวหน้าผู้ฝึกสอนคนปัจจุบัน · ยุคที่ {CS_COACHES.length}</span>
            <span className={`${h} mt-5 block text-4xl font-semibold leading-tight sm:text-5xl`}>{now.name}</span>
            <span className="mt-2 block text-white/60">{[now.nameEn, now.country, nowCoach.period].filter(Boolean).join(" · ")}</span>
            {now.record && (
              <span className="mt-8 block">
                <span className="grid grid-cols-5 divide-x divide-white/10 border-y border-white/10">
                  {[
                    ["แข่ง", now.record.p, ""],
                    ["ชนะ", now.record.w, "text-emerald-400"],
                    ["เสมอ", now.record.d, ""],
                    ["แพ้", now.record.l, "text-[#FF5A6E]"],
                    ["อัตราชนะ", `${now.record.pct}%`, "text-[#E3C46B]"],
                  ].map(([k, v, c]) => (
                    <span key={k} className="px-3 py-4 first:pl-0 sm:px-5">
                      <span className={`${h} block text-2xl font-semibold leading-none sm:text-4xl ${c}`}>{v}</span>
                      <span className="mt-1.5 block text-xs text-white/55">{k}</span>
                    </span>
                  ))}
                </span>
              </span>
            )}
            {now.honours.length > 0 && (
              <span className="mt-6 block space-y-2">
                {now.honours.slice(0, 3).map((x) => (
                  <span key={x} className="flex items-start gap-2.5 text-sm leading-relaxed text-white/80">
                    <Trophy className="mt-0.5 h-4 w-4 flex-none text-[#E3C46B]" aria-hidden />
                    {x}
                  </span>
                ))}
              </span>
            )}
            <span className="mt-8 inline-flex items-center gap-3 text-sm font-semibold">
              ดูประวัติและผลงาน
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors group-hover:bg-[#D21F3C]">
                <ArrowRight className="h-5 w-5" />
              </span>
            </span>
          </span>
        </Link>

        {/* ===== ทุกยุค แยกตามทศวรรษ (ล่าสุดก่อน) ===== */}
        <div>
          <h2 className={`${h} text-3xl font-semibold leading-snug sm:text-[2.5rem]`}>ทุกยุคของทีมชาติไทย</h2>
          <p className="mt-3 text-white/60">ตั้งแต่ยุคแรก พ.ศ. 2499 · ล่าสุดอยู่บนสุด</p>
          <div className="mt-12 space-y-16">
            {decades.map((d) => {
              const list = eras.filter(({ c }) => Math.floor(startYear(c) / 10) * 10 === d).reverse();
              return (
                <section key={d} className="grid gap-8 border-t border-white/10 pt-10 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10">
                  <div className="lg:sticky lg:top-28 lg:self-start">
                    <p className="text-sm font-semibold text-[#CDBB7E]">ทศวรรษ</p>
                    <p className={`${h} mt-1 text-5xl font-semibold leading-none`}>{d}</p>
                    <p className="mt-2 text-sm text-white/55">{list.length} ยุค</p>
                  </div>
                  <ul className="grid grid-cols-2 items-start gap-x-4 gap-y-12 sm:grid-cols-3 sm:gap-x-6 xl:grid-cols-4">
                    {list.map(({ c, era }) => (
                      <li key={c.name + c.period}>
                        <CoachTile c={c} era={era} href={coachHrefOf(people, c)} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-white/45">
          ข้อมูล ณ {CS_UPDATED} · ช่วงเวลา สถิติ และผลงานอ้างอิง Wikipedia ภาษาไทย (ยุคแรกๆ ไม่มีบันทึกสถิติในต้นฉบับ) · ภาพบางส่วนจาก Wikimedia Commons
        </p>
      </div>
    </CsShell>
  );
}
