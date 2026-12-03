import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { PageHead, PageNav } from "@/components/fa-home/FaPage";
import { CARD } from "@/components/fa-home/ui";
import { DOCUMENTS, faMeta, section } from "@/lib/fa-home";

export const metadata = faMeta({ title: section("documents").th, description: section("documents").desc, path: "/documents" });

// เอกสารและระเบียบการดาวน์โหลด — ยังไม่มีไฟล์จริง (ใส่ href ใน src/lib/fa-home.ts เมื่อมีไฟล์)
export default function DocumentsPage() {
  return (
    <>
      <PageHead id="documents" />
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16">
        <ul className="grid gap-3 md:grid-cols-2">
          {DOCUMENTS.map((d) => {
            const inner = (
              <>
                <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-[#0C3A5D] text-[#CDBB7E]">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-[#7D6B2C]">
                    {d.code} · {d.type}
                  </span>
                  <span className="block font-semibold leading-snug text-[#0C3A5D]">{d.title}</span>
                </span>
                {d.href ? <ArrowRight className="h-5 w-5 flex-none text-[#7D6B2C]" /> : <span className="flex-none rounded-full bg-[#F6F4EE] px-3 py-1 text-xs font-medium text-slate-500">เร็วๆ นี้</span>}
              </>
            );
            return (
              <li key={d.code}>
                {d.href ? (
                  <Link href={d.href} className={`flex items-center gap-4 p-5 transition-transform hover:-translate-y-0.5 ${CARD}`}>
                    {inner}
                  </Link>
                ) : (
                  <div className={`flex items-center gap-4 p-5 ${CARD}`}>{inner}</div>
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
