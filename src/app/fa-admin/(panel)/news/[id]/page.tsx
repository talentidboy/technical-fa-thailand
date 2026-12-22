import { requireFaUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { NewsEditor } from "@/components/fa-admin/NewsEditor";

export const metadata = { title: "แก้ไขข่าว" };

export default async function EditFaNews({ params }: { params: Promise<{ id: string }> }) {
  await requireFaUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const n = await prisma.faNews.findUnique({ where: { id } });
  if (!n) notFound();
  const [highlight, hero] = await Promise.all([
    prisma.faNews.count({ where: { highlight: true, published: true, id: { not: id } } }),
    prisma.faNews.count({ where: { heroSlide: true, published: true, id: { not: id } } }),
  ]);
  return (
      <NewsEditor
        key={n.updatedAt.toISOString()}
        slug={n.slug}
        edited={n.updatedBy ? `แก้ล่าสุด ${n.updatedAt.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" })} โดย ${n.updatedBy.split("@")[0]}` : undefined}
        counts={{ highlight, hero }}
        initial={{
          id: n.id,
          title: n.title,
          category: n.category,
          date: n.publishedAt.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }),
          coverUrl: n.coverUrl,
          coverW: n.coverW,
          coverH: n.coverH,
          linkUrl: n.linkUrl,
          blocks: Array.isArray(n.blocks) ? (n.blocks as unknown[]) : [],
          highlight: n.highlight,
          heroSlide: n.heroSlide,
          published: n.published,
        }}
      />
  );
}
