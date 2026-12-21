import { NewsBrowser, type CsNewsItem } from "@/components/changsuek/CsBrowse";
import { CsPageHead } from "@/components/changsuek/CsPageHead";
import { CsShell } from "@/components/changsuek/CsUi";
import { faNtNews } from "@/lib/fa-cms/store";
import { faMeta, faNewsDate } from "@/lib/fa-home";
import { NT_NEWS } from "@/lib/nt-labels";

export const metadata = faMeta({ title: NT_NEWS, description: "ข่าวฟุตบอลทีมชาติไทย ชาย หญิง และเยาวชน จากสมาคมกีฬาฟุตบอลแห่งประเทศไทยฯ", path: "/thailand-national-team/news", image: "/changsuek/crest.webp" });

// ข่าวฟุตบอลทีมชาติไทย: ข่าวหมวดฟุตบอลชาย/หญิง ทีมชาติไทย (ดึงมาจากข่าวทางการของสมาคมฯ) — อ่านเต็มที่ /thailand-national-team/news/<id>
export const revalidate = 300;

export default async function ChangsuekNewsPage() {
  const items: CsNewsItem[] = (await faNtNews()).map((a) => ({ id: a.id, title: a.title, date: faNewsDate(a.date), thumb: a.thumb, cover: a.cover?.src ?? null, tag: a.tag === "National Team Women" ? "women" : "men" }));
  return (
    <CsShell>
      <CsPageHead crumb="ข่าว" eyebrow="Thailand National Team News" title={NT_NEWS} sub="ข่าวฟุตบอลทีมชาติไทยทุกชุด ทั้งฟุตบอลชาย ฟุตบอลหญิง และเยาวชน — ประกาศรายชื่อ ผลการแข่งขัน และบทสัมภาษณ์" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <NewsBrowser items={items} />
      </div>
    </CsShell>
  );
}
