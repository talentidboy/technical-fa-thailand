import { NewsBrowser, type CsNewsItem } from "@/components/changsuek/CsBrowse";
import { CsPageHead } from "@/components/changsuek/CsPageHead";
import { CsShell } from "@/components/changsuek/CsUi";
import { FA_ARTICLES } from "@/lib/fa-articles";
import { faMeta, faNewsDate } from "@/lib/fa-home";

export const metadata = faMeta({ title: "ข่าวช้างศึก", description: "ข่าวทีมชาติไทย ชาย หญิง และเยาวชน จากสมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ", path: "/chang-suek/news", image: "/changsuek/crest.webp" });

// ข่าวช้างศึก: ข่าวหมวดทีมชาติชาย/หญิง (ดึงมาจากข่าวทางการของสมาคมฯ) — อ่านเต็มที่ /chang-suek/news/<id>
export default function ChangsuekNewsPage() {
  const items: CsNewsItem[] = FA_ARTICLES.filter((a) => a.tag).map((a) => ({ id: a.id, title: a.title, date: faNewsDate(a.date), thumb: a.thumb, tag: a.tag === "National Team Women" ? "women" : "men" }));
  return (
    <CsShell>
      <CsPageHead band={["LATEST NEWS", "CHANGSUEK", "WAR ELEPHANTS"]} crumb="ข่าว" eyebrow="Changsuek News" title="ข่าวช้างศึก" sub="ข่าวทีมชาติไทยทุกชุด ทั้งชาย หญิง และเยาวชน — ประกาศรายชื่อ ผลการแข่งขัน และบทสัมภาษณ์" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <NewsBrowser items={items} />
      </div>
    </CsShell>
  );
}
