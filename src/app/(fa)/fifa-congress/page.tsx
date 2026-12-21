import { PageHead, PageNav, PageShell, SectionTitle, WRAP, faCover } from "@/components/fa-home/FaPage";
import { Count, Parallax, Rv, Tilt } from "@/components/fa-home/FaMotion";
import { NewsCard, h } from "@/components/fa-home/ui";
import fx from "@/components/fa-home/fa.module.css";
import { faArticleHref } from "@/lib/fa-articles";
import { faNewsList } from "@/lib/fa-cms/store";
import { faMeta, faNewsDate, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: "FIFA Congress และความร่วมมือระหว่างประเทศ", description: section("fifa").desc, path: "/fifa-congress" });

const PILLARS = [
  { k: "Governance", th: "ธรรมาภิบาล", text: "แนวทางการบริหารองค์กรตามมาตรฐาน FIFA และ AFC" },
  { k: "Development", th: "โครงการพัฒนา", text: "โครงสร้างพื้นฐาน การพัฒนาผู้ฝึกสอน ผู้ตัดสิน และเยาวชน" },
  { k: "Membership", th: "สิทธิประโยชน์สมาชิก", text: "ความร่วมมือและสิทธิประโยชน์ในฐานะสมาชิก FIFA และ AFC" },
];

// ฟุตบอลไทยบนเวทีโลก: ตัวเลขนับขึ้น (สมาชิกฟีฟ่าลำดับที่ 37 · ปีที่เข้าร่วม FIFA/AFC/AFF) · 3 ด้านความร่วมมือ · ข่าวที่เกี่ยวข้อง (ข่าวทางการ)
const RELATED = ["6dWl3", "8Mx8u", "TeCgs"];

export const revalidate = 300;

export default async function FifaCongressPage() {
  const all = await faNewsList();
  const related = RELATED.map((id) => all.find((a) => a.id === id)).filter((a) => !!a);
  return (
    <PageShell>
      <PageHead id="fifa" title="FIFA Congress" intro="ขับเคลื่อนนโยบายธรรมาภิบาล โครงการพัฒนาโครงสร้างพื้นฐาน สิทธิประโยชน์สมาชิก และโครงการเยาวชนร่วมกับ FIFA และ AFC อย่างต่อเนื่อง" image={faCover("6dWl3")} />

      {/* ฟุตบอลไทยบนเวทีโลก */}
      <section className="relative isolate overflow-hidden bg-[#0C3A5D] py-24 text-white sm:py-32">
        <Parallax speed={0.22} className="pointer-events-none absolute inset-x-0 top-1/4 -z-10 select-none text-center">
          <span aria-hidden className={`${h} ${fx.outline} block text-[30vw] font-bold leading-none text-white/[0.07]`}>
            FIFA
          </span>
        </Parallax>
        <div className={WRAP}>
          <SectionTitle kicker="International" title="ฟุตบอลไทยบนเวทีโลก" light />
          <dl className="mt-14 grid gap-px overflow-hidden rounded-[1.75rem] bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { v: 37, u: "ของโลก", l: "สมาชิกฟีฟ่าลำดับที่ 37 และเป็นชาติแรกของเอเชีย" },
              { v: 2468, u: "", l: "พ.ศ. ที่เข้าเป็นสมาชิกสหพันธ์ฟุตบอลนานาชาติ (ฟีฟ่า)" },
              { v: 2497, u: "", l: "พ.ศ. ที่เข้าเป็นสมาชิกสมาพันธ์ฟุตบอลเอเชีย (เอเอฟซี)" },
              { v: 2527, u: "", l: "พ.ศ. ที่ร่วมก่อตั้งสหพันธ์ฟุตบอลอาเซียน (เอเอฟเอฟ)" },
            ].map((s, k) => (
              <Rv key={s.l} delay={k * 120} className="bg-[#0C3A5D]">
                <div className="flex h-full flex-col-reverse justify-end p-7 sm:p-8">
                  <dt className="mt-3 text-sm leading-relaxed text-white/70">{s.l}</dt>
                  <dd className="flex items-baseline gap-2">
                    <Count to={s.v} className={`${h} text-6xl font-bold leading-none text-[#E3C46B] sm:text-7xl`} />
                    {s.u && <span className={`${h} text-xl font-semibold`}>{s.u}</span>}
                  </dd>
                </div>
              </Rv>
            ))}
          </dl>
        </div>
      </section>

      {/* 3 ด้านความร่วมมือ */}
      <section className={`${WRAP} pt-24 sm:pt-32`}>
        <SectionTitle kicker="Pillars" title="ความร่วมมือกับ FIFA และ AFC" className="mb-12" />
        <ul className="grid gap-5 md:grid-cols-3">
          {PILLARS.map((x, i) => (
            <li key={x.k}>
              <Rv v="up" delay={i * 120} className="h-full">
                <Tilt className="h-full rounded-[1.75rem]">
                  <div className="relative isolate flex h-full min-h-72 flex-col justify-end overflow-hidden rounded-[1.75rem] bg-[#041627] p-7 text-white sm:p-9">
                    <span aria-hidden className={`${h} absolute -right-3 -top-4 -z-10 select-none text-[9rem] font-bold leading-none text-transparent [-webkit-text-stroke:2px_rgb(227_196_107/0.25)] transition-transform duration-700 group-hover:-translate-x-3`}>
                      {i + 1}
                    </span>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E3C46B]">{x.k}</p>
                    <p className={`${h} mt-2 text-3xl font-bold`}>{x.th}</p>
                    <p className="mt-3 leading-relaxed text-white/70">{x.text}</p>
                  </div>
                </Tilt>
              </Rv>
            </li>
          ))}
        </ul>
      </section>

      {/* ข่าวที่เกี่ยวข้อง */}
      {related.length > 0 && (
        <section className={`${WRAP} pt-24 sm:pt-32`}>
          <SectionTitle kicker="Related News" title="ข่าวความร่วมมือระหว่างประเทศ" href="/news" more="ข่าวทั้งหมด" className="mb-10" />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a, i) => (
              <li key={a.id}>
                <Rv v="clip" delay={i * 100} className="h-full">
                  <NewsCard n={{ key: a.id, title: a.title, date: faNewsDate(a.date), image: a.thumb, href: faArticleHref(a.id), external: false }} />
                </Rv>
              </li>
            ))}
          </ul>
        </section>
      )}
      <PageNav id="fifa" />
    </PageShell>
  );
}
