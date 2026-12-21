import { notFound } from "next/navigation";
import { faMeta } from "@/lib/fa-home";
import { faArticleHref, type FaBlock } from "@/lib/fa-articles";
import { faNewsArticle, faNewsList } from "@/lib/fa-cms/store";
import { FaArticleView } from "@/components/fa-home/FaArticleView";

export const revalidate = 300;

// ที่อยู่ข่าว /news/fa-<slug> — slug ของข่าวเดิมที่ดึงมาจาก fathailand.org คงเดิม · ข่าวใหม่จากหลังบ้านได้ slug สุ่ม
const slugOf = (id: string) => (id.startsWith("fa-") ? id.slice(3) : null);

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const slug = slugOf((await params).id);
  const fa = slug ? await faNewsArticle(slug) : null;
  if (!fa) return { title: "ไม่พบข่าว" };
  const lead = fa.blocks.find((b): b is Extract<FaBlock, { p: string }> => "p" in b)?.p ?? fa.title;
  return faMeta({ title: fa.title, description: lead.slice(0, 160), path: faArticleHref(fa.id), image: fa.cover?.src });
}

// หน้าอ่านข่าว (เว็บสมาคมฯ) · ข่าวประกาศของฝ่ายเทคนิค (/news/<เลข>) ยกเลิกแล้ว จึงขึ้น "ไม่พบหน้านี้"
export default async function NewsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const slug = slugOf((await params).id);
  const [fa, all] = await Promise.all([slug ? faNewsArticle(slug) : null, faNewsList()]);
  if (!fa) notFound();
  return <FaArticleView a={fa} all={all} link={fa.link} />;
}
