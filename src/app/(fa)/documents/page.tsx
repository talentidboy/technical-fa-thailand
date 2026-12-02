import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { display as condensed } from "@/components/typefaces/federation";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { DOCUMENTS, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("documents").th, description: section("documents").desc, path: "/documents" });

const c = condensed.className;

// เอกสารและระเบียบการดาวน์โหลด — ยังไม่มีไฟล์จริง (ใส่ href ใน src/lib/fa-home.ts เมื่อมีไฟล์)
export default function DocumentsPage() {
  return (
    <>
      <PageHead id="documents" />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <ul>
          {DOCUMENTS.map((d) => {
            const inner = (
              <>
                <span className={`${c} hidden w-24 flex-none text-sm font-bold uppercase tracking-[0.15em] text-slate-400 sm:block`}>{d.code}</span>
                <FileText className="h-5 w-5 flex-none text-[#0C3A5D]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-[#7D6B2C]">{d.type}</span>
                  <span className="block font-semibold leading-snug">{d.title}</span>
                </span>
                {d.href ? <ArrowRight className="h-5 w-5 flex-none" /> : <span className="flex-none bg-[#F6F4EE] px-2 py-0.5 text-xs font-semibold text-slate-500">เร็วๆ นี้</span>}
              </>
            );
            return (
              <li key={d.code} className="border-b border-slate-300">
                {d.href ? (
                  <Link href={d.href} className="flex items-center gap-4 py-5 hover:text-[#7D6B2C]">
                    {inner}
                  </Link>
                ) : (
                  <div className="flex items-center gap-4 py-5">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <PageNav id="documents" />
    </>
  );
}
