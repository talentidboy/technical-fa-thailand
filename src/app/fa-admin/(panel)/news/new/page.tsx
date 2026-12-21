import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/admin/ui";
import { NewsEditor } from "@/components/fa-admin/NewsEditor";

export const metadata = { title: "เขียนข่าว" };

export default async function NewFaNews() {
  const [highlight, hero] = await Promise.all([
    prisma.faNews.count({ where: { highlight: true, published: true } }),
    prisma.faNews.count({ where: { heroSlide: true, published: true } }),
  ]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  return (
    <>
      <PageHeader title="เขียนข่าว" back={{ href: "/fa-admin/news", label: "ข่าวทั้งหมด" }} />
      <NewsEditor
        slug={null}
        counts={{ highlight, hero }}
        initial={{ title: "", category: "fa", date: today, coverUrl: null, coverW: null, coverH: null, linkUrl: null, blocks: [{ p: "" }], highlight: false, heroSlide: false, published: true }}
      />
    </>
  );
}
