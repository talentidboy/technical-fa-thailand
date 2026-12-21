import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PageHeader, btn } from "@/components/admin/ui";
import { DocEditor } from "@/components/fa-admin/DocEditor";
import { FA_DOCS, docShape, isDocKey } from "@/lib/fa-cms/docs";
import { docDefault } from "@/lib/fa-cms/defaults";
import { faDocForEdit } from "@/lib/fa-cms/store";

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return { title: isDocKey(key) ? FA_DOCS[key].title : "ไม่พบหัวข้อ" };
}

// แก้หัวข้อเนื้อหา (ทำเนียบโค้ชชุดใหญ่ · เอกสาร · ผู้สนับสนุน · ติดต่อ)
export default async function FaContentPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isDocKey(key)) notFound();
  const def = FA_DOCS[key];
  const fields = docShape(def);
  const { data, saved } = await faDocForEdit(key, fields, docDefault(key));
  return (
    <>
      <PageHeader
        title={def.title}
        description={
          <>
            {def.desc}
            {saved && <span className="mt-1 block text-xs text-slate-400">แก้ล่าสุด {saved.at.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" })}{saved.by ? ` โดย ${saved.by}` : ""}</span>}
          </>
        }
        actions={
          <Link href={def.site} target="_blank" className={btn.secondary}>
            <ArrowUpRight className="h-4 w-4" />
            ดูหน้าเว็บ
          </Link>
        }
      />
      <DocEditor key={saved?.at.toISOString() ?? "default"} docKey={key} fields={fields} initial={data ?? {}} saved={!!saved} />
    </>
  );
}
