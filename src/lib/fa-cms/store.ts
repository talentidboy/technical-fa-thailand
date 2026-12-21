import { unstable_cache } from "next/cache";
import { prisma } from "../prisma";
import { CS_TEAMS, CS_UPDATED, type CsCoach, type CsTeam } from "../changsuek";
import { FA_ARTICLES, type FaArticle, type FaBlock } from "../fa-articles";
import type { FaNavItem } from "../fa-nav";
import type { BoardMember } from "../fa-home";
import type { Sponsor } from "../sponsors";
import { sanitizeDoc, type Field } from "./fields";
import { FA_DOCS, HERO_FALLBACK, MAX_HIGHLIGHTS, TEAM_FIELDS, teamKey, type DocKey } from "./docs";
import { docDefault } from "./defaults";

// ตัวอ่านข้อมูลของเว็บ FA Thailand จากฐานข้อมูล (ข่าว: fa_news · เนื้อหาอื่น: fa_content) สำหรับหน้าสาธารณะ
// · ผลถูกเก็บไว้ 5 นาที (แท็ก "fa") — หลังบ้านบันทึกแล้วเรียก updateTag("fa") หน้าเว็บได้ข้อมูลใหม่ทันที
// · อ่านฐานข้อมูลไม่ได้ (เช่น ยังไม่ได้สร้างตาราง) → ใช้ข้อมูลเดิมในโค้ด หน้าเว็บไม่พัง

export const FA_TAG = "fa";
const TTL = 300;

const bkkDate = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
const TAGS = { men: "National Team Men", women: "National Team Women" } as const;

// ---------- ข่าว ----------

// ข่าวในรายการ (ไม่มีเนื้อข่าว — เนื้อข่าวอ่านทีละข่าวที่ faNewsArticle)
export type FaNewsMeta = Omit<FaArticle, "blocks"> & { highlight: boolean; hero: boolean };
export type FaNewsFull = FaArticle & { link: string | null };

// ข่าวเดิมในโค้ด — ใช้เมื่ออ่านตาราง fa_news ไม่ได้ (ปักหมุดตามที่หน้าเว็บแสดงก่อนมีหลังบ้าน)
const LEGACY_HIGHLIGHT = ["6dWl3", "hm6Nf", "n6rQh"];
const LEGACY_HERO = ["2EqgF", "UKC-W", "8Mx8u", "G-9bm", "Sw-ZQ"];
const legacyList = (): FaNewsMeta[] =>
  [...FA_ARTICLES]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((a) => ({ id: a.id, title: a.title, date: a.date, tag: a.tag, cover: a.cover, thumb: a.thumb, highlight: LEGACY_HIGHLIGHT.includes(a.id), hero: LEGACY_HERO.includes(a.id) }));

const listCached = unstable_cache(
  async (): Promise<FaNewsMeta[]> => {
    const rows = await prisma.faNews.findMany({
      where: { published: true },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      select: { slug: true, title: true, category: true, coverUrl: true, coverW: true, coverH: true, thumbUrl: true, publishedAt: true, highlight: true, heroSlide: true },
    });
    return rows.map((r) => ({
      id: r.slug,
      title: r.title,
      date: bkkDate(r.publishedAt),
      ...(r.category === "men" || r.category === "women" ? { tag: TAGS[r.category] } : {}),
      cover: r.coverUrl ? { src: r.coverUrl, w: r.coverW ?? 1600, h: r.coverH ?? 900 } : null,
      thumb: r.thumbUrl ?? r.coverUrl,
      highlight: r.highlight,
      hero: r.heroSlide,
    }));
  },
  ["fa-news-list"],
  { revalidate: TTL, tags: [FA_TAG] },
);

// ข่าวที่เผยแพร่แล้วทั้งหมด ใหม่สุดก่อน
export async function faNewsList(): Promise<FaNewsMeta[]> {
  try {
    return await listCached();
  } catch (err) {
    console.error("[fa-cms] อ่านข่าวไม่ได้ ใช้ข่าวเดิมในโค้ด", err);
    return legacyList();
  }
}

// ข่าวฟุตบอลทีมชาติไทย (หมวดฟุตบอลชาย/หญิง)
export const faNtNews = async () => (await faNewsList()).filter((a) => a.tag);

export async function faNewsArticle(slug: string): Promise<FaNewsFull | null> {
  try {
    return await unstable_cache(
      async (): Promise<FaNewsFull | null> => {
        const r = await prisma.faNews.findFirst({ where: { slug, published: true } });
        if (!r) return null;
        return {
          id: r.slug,
          title: r.title,
          date: bkkDate(r.publishedAt),
          ...(r.category === "men" || r.category === "women" ? { tag: TAGS[r.category] } : {}),
          cover: r.coverUrl ? { src: r.coverUrl, w: r.coverW ?? 1600, h: r.coverH ?? 900 } : null,
          thumb: r.thumbUrl ?? r.coverUrl,
          blocks: (Array.isArray(r.blocks) ? r.blocks : []) as FaBlock[],
          link: r.linkUrl,
        };
      },
      ["fa-news-article", slug],
      { revalidate: TTL, tags: [FA_TAG] },
    )();
  } catch (err) {
    console.error("[fa-cms] อ่านข่าวไม่ได้ ใช้ข่าวเดิมในโค้ด", err);
    const a = FA_ARTICLES.find((x) => x.id === slug);
    return a ? { ...a, link: null } : null;
  }
}

function shuffle<T>(arr: T[]) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// "เรื่องเด่นของสมาคมฯ" 3 ข่าว: ข่าวที่ติ๊กปักหมุดไว้ (ใหม่สุดก่อน) แล้วเติมช่องที่เหลือด้วยข่าวอื่นแบบสุ่ม (เฉพาะข่าวที่มีภาพ)
// สุ่มใหม่ทุกครั้งที่หน้าเว็บสร้างใหม่ (ทุก 5 นาที หรือเมื่อหลังบ้านบันทึก)
export async function faHighlights(): Promise<FaNewsMeta[]> {
  const all = await faNewsList();
  const pinned = all.filter((a) => a.highlight).slice(0, MAX_HIGHLIGHTS);
  const rest = shuffle(all.filter((a) => !a.highlight && (a.thumb || a.cover)));
  return [...pinned, ...rest].slice(0, MAX_HIGHLIGHTS);
}

// สไลด์ภาพใหญ่ส่วนบนของหน้าแรก: ข่าวที่เลือก "ขึ้นสไลด์" (ต้องมีภาพปก) · ไม่ได้เลือกเลย = ข่าวล่าสุดที่มีภาพปก
export async function faHeroSlides(): Promise<FaNewsMeta[]> {
  const all = (await faNewsList()).filter((a) => a.cover);
  const picked = all.filter((a) => a.hero);
  return picked.length ? picked : all.slice(0, HERO_FALLBACK);
}

// ---------- เนื้อหาอื่น (fa_content) ----------

type Row = { key: string; data: unknown; updatedAt: string };
const rowsCached = unstable_cache(
  async (): Promise<Row[]> => (await prisma.faContent.findMany()).map((r) => ({ key: r.key, data: r.data, updatedAt: r.updatedAt.toISOString() })),
  ["fa-content-rows"],
  { revalidate: TTL, tags: [FA_TAG] },
);
async function rows(): Promise<Row[]> {
  try {
    return await rowsCached();
  } catch (err) {
    console.error("[fa-cms] อ่านเนื้อหาไม่ได้ ใช้ค่าเริ่มต้นในโค้ด", err);
    return [];
  }
}

async function readDoc(key: DocKey) {
  const row = (await rows()).find((r) => r.key === key);
  return row ? sanitizeDoc(FA_DOCS[key].fields, row.data) : docDefault(key);
}

type Link = { label: string; href: string; external: boolean };

export async function faMenu(): Promise<FaNavItem[]> {
  const d = (await readDoc("menu")) as { items: (Link & { dropdown: "teams" | null; children: Link[] })[] };
  return d.items.map((n) => ({ label: n.label, href: n.href, external: n.external || undefined, dropdown: n.dropdown, children: n.children.length ? n.children.map((c) => ({ label: c.label, href: c.href, external: c.external || undefined })) : undefined }));
}

export async function faQuickLinks() {
  const d = (await readDoc("quicklinks")) as { items: (Link & { sub: string | null })[] };
  return d.items.map((q, i) => ({ ...q, n: String(i + 1).padStart(2, "0") }));
}

export type FaContact = { address: string; phone: string; phoneHref: string; email: string; mapUrl: string | null };
export async function faContact(): Promise<FaContact> {
  const d = (await readDoc("contact")) as Omit<FaContact, "phoneHref">;
  // ปุ่มโทร: ตัวเลขจากช่องโทรศัพท์ (หลายเบอร์คั่นด้วย , หรือ / ใช้เบอร์แรก)
  const first = d.phone.split(/[,/]/)[0] ?? "";
  return { ...d, phoneHref: `tel:${first.replace(/[^\d+]/g, "")}` };
}

export async function faDocuments() {
  const d = (await readDoc("documents")) as { items: { code: string | null; type: string; title: string; href: string | null }[] };
  return d.items.map((x) => ({ code: x.code ?? "", type: x.type, title: x.title, href: x.href ?? undefined }));
}

export async function faBoard(): Promise<{ term: string; groups: { key: string; title: string; members: BoardMember[] }[] }> {
  const d = (await readDoc("board")) as { term: string; groups: { key: string; title: string; members: { name: string; role: string; photo: string | null }[] }[] };
  return { term: d.term, groups: d.groups.map((g) => ({ ...g, members: g.members.map((m) => ({ ...m, photo: m.photo ?? "" })) })) };
}

export async function faSponsors(): Promise<Sponsor[]> {
  const d = (await readDoc("sponsors")) as { items: { name: string; logo: string | null; tier: "main" | "partner" }[] };
  return d.items.filter((s) => s.logo).map((s) => ({ name: s.name, logo: s.logo!, tier: s.tier }));
}

export async function faCoaches(): Promise<CsCoach[]> {
  return ((await readDoc("coaches")) as { items: CsCoach[] }).items;
}

// ทีมชาติไทยทุกชุด: ข้อมูลเดิมในโค้ด + ส่วนที่แก้จากหลังบ้าน (ทีมละแถว key = team:<slug>) · ลำดับ/รหัส/ที่อยู่หน้า/กลุ่มทีม คงเดิม
export async function faTeams(): Promise<CsTeam[]> {
  const all = await rows();
  return CS_TEAMS.map((t) => {
    const row = all.find((r) => r.key === teamKey(t.slug));
    if (!row) return t;
    const o = sanitizeDoc(TEAM_FIELDS as Field[], row.data) as Partial<CsTeam> & { coaches: CsCoach[] };
    return { ...t, ...o, coaches: o.coaches.length ? o.coaches : null } as CsTeam;
  });
}

export const faTeam = async (slug: string) => (await faTeams()).find((t) => t.slug === slug);

// "ข้อมูล ณ ..." ของหน้าทีมชาติ: วันที่แก้ข้อมูลทีม/ทำเนียบโค้ชจากหลังบ้านครั้งล่าสุด · ยังไม่เคยแก้ = วันที่ของข้อมูลเดิม
export async function faNtUpdated(): Promise<string> {
  const last = (await rows())
    .filter((r) => r.key.startsWith("team:") || r.key === "coaches")
    .map((r) => r.updatedAt)
    .sort()
    .pop();
  return last ? new Date(last).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "long", year: "numeric" }) : CS_UPDATED;
}

// สำหรับหน้าแอดมิน: ค่าปัจจุบันของหัวข้อ (ยังไม่เคยบันทึก = ค่าเริ่มต้น) — อ่านตรงจากฐานข้อมูล ไม่ผ่านแคช
export async function faDocForEdit(key: string, fields: Field[], fallback: Record<string, unknown> | null) {
  const row = await prisma.faContent.findUnique({ where: { key } });
  return { data: row ? sanitizeDoc(fields, row.data) : fallback, saved: row ? { at: row.updatedAt, by: row.updatedBy } : null };
}
