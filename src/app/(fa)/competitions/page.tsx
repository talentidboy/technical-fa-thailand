import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { DirectoryTabs } from "@/components/fa-home/Sections";
import { faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: "การแข่งขัน ทีมชาติ การอบรม", description: section("competitions").desc, path: "/competitions" });

// การแข่งขัน · ทีมชาติ · การอบรม · ใบอนุญาต — 4 แท็บ (?tab=competitions|teams|coaching|licensing)
export default async function CompetitionsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return (
    <>
      <PageHead id="competitions" dark />
      <section className="bg-[#0C3A5D] text-white">
        <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20">
          <DirectoryTabs initial={tab} />
        </div>
      </section>
      <PageNav id="competitions" />
    </>
  );
}
