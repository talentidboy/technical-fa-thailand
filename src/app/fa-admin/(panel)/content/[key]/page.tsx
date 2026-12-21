import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PageHeader, btn } from "@/components/admin/ui";
import { DocEditor } from "@/components/fa-admin/DocEditor";
import { FA_DOCS, isDocKey } from "@/lib/fa-cms/docs";
import { docDefault } from "@/lib/fa-cms/defaults";
import { faDocForEdit } from "@/lib/fa-cms/store";

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return { title: isDocKey(key) ? FA_DOCS[key].title : "ไม่พบหัวข้อ" };
}

// แก้หัวข้อเนื้อหา (แถบเมนู · ลิงก์ด่วน · ทำเนียบโค้ช · สภากรรมการ · เอกสาร · ผู้สนับสนุน · ติดต่อ)
export default async function FaContentPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!isDocKey(key)) notFound();
  const def = FA_DOCS[key];
  const { data, saved } = await faDocForEdit(key, def.fields, docDefault(key));
  return (
    <>
      <PageHeader
        title={def.title}
        description={
          <>
            {def.desc}
            <span className="mt-1 block text-xs text-slate-400">{saved ? `แก้ล่าสุด ${saved.at.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" })}${saved.by ? ` โดย ${saved.by}` : ""}` : "ยังใช้ข้อมูลเดิม (ยังไม่เคยแก้จากหลังบ้าน)"}</span>
          </>
        }
        actions={
          <Link href={def.site} target="_blank" className={btn.secondary}>
            <ArrowUpRight className="h-4 w-4" />
            ดูหน้าเว็บ
          </Link>
        }
      />
      <DocEditor key={saved?.at.toISOString() ?? "default"} docKey={key} fields={def.fields} initial={data ?? {}} saved={!!saved} />
    </>
  );
}
