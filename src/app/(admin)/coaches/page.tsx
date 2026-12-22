import { canManage } from "@/lib/auth/permissions";
import { coachName, coachInitial } from "@/lib/coach/name";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createCoach } from "./actions";
import { importCoachesCsv } from "./import/actions";
import { getCurrentUser, requireArea } from "@/lib/auth";
import { Search, ChevronRight, ChevronLeft, Download, Upload } from "lucide-react";
import { PageHeader, btn, inputCls } from "@/components/admin/ui";
import { AutoSubmitForm } from "@/components/ui/AutoSubmitForm";
import { ThaiFileInput } from "@/components/ui/ThaiInputs";
import { AddCoachModal } from "@/components/coach/AddCoachModal";
import {
  LICENSE_TYPES,
  RECORD_TYPES,
  LICENSE_STATUS_OPTIONS,
} from "@/lib/constants";
import { buildCoachWhere, getDistinctResidences } from "@/lib/coach/filters";
import { getCountryOptions, getFlagEmoji } from "@/lib/geo/countries";
import { getProvinceOptions } from "@/lib/geo/thai-address";

const PAGE_SIZE = 50;

type SearchParams = {
  q?: string;
  licenseType?: string;
  recordType?: string;
  residence?: string;
  status?: string;
  imported?: string;
  skipped?: string;
  page?: string;
  new?: string;
};

export default async function CoachesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireArea("coach");
  const params = await searchParams;
  const user = await getCurrentUser();
  const isAdmin = canManage(user, "coach");

  const page = Math.max(0, Number(params.page ?? 0) || 0);
  const where = buildCoachWhere(params);
  const [coaches, total, residences] = await Promise.all([
    prisma.coach.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { licenseRecords: true } } },
      take: PAGE_SIZE,
      skip: page * PAGE_SIZE,
    }),
    prisma.coach.count({ where }),
    getDistinctResidences(),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);

  const pageQuery = (p: number) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(
        ([k, v]) =>
          v && ["q", "licenseType", "recordType", "residence", "status"].includes(k),
      ) as [string, string][],
    );
    if (p > 0) q.set("page", String(p));
    const qs = q.toString();
    return qs ? `/coaches?${qs}` : "/coaches";
  };

  const hasFilters = Boolean(
    params.q ||
      params.licenseType ||
      params.recordType ||
      params.residence ||
      params.status,
  );

  const exportQuery = new URLSearchParams(
    Object.entries(params).filter(([k]) =>
      ["q", "licenseType", "recordType", "residence", "status"].includes(k),
    ) as [string, string][],
  ).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        title="รายชื่อผู้ฝึกสอน"
        description={`${total.toLocaleString()} คน${hasFilters ? " ตามตัวกรอง" : " ในระบบ"}`}
        actions={
          <>
            <a href={`/coaches/export${exportQuery ? `?${exportQuery}` : ""}`} className={btn.secondary}>
              <Download className="h-4 w-4" />
              {hasFilters ? "ส่งออก Excel (ตามตัวกรอง)" : "ส่งออก Excel"}
            </a>
            {isAdmin && (
              <AddCoachModal
                action={createCoach}
                autoOpen={params.new !== undefined}
                countryOptions={getCountryOptions().map((c) => ({
                  value: c.code,
                  label: `${getFlagEmoji(c.code) ?? ""} ${c.nameTh}`.trim(),
                }))}
                provinces={getProvinceOptions()}
              />
            )}
          </>
        }
      />

      {params.imported !== undefined && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          นำเข้าข้อมูลสำเร็จ {params.imported} รายการ
          {Number(params.skipped) > 0 && ` (ข้าม ${params.skipped} รายการที่มี AFC ID ซ้ำ)`}
        </div>
      )}

      {/* ตัวกรอง: เลือกแล้วค้นหาทันที · ช่องค้นหากด Enter */}
      <AutoSubmitForm className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-[1_1_16rem]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="text" name="q" aria-label="ค้นหา" defaultValue={params.q} placeholder="ค้นหาชื่อ, AFC ID, จังหวัด" className={`${inputCls} pl-9`} />
        </div>
        <select name="licenseType" aria-label="ระดับใบอนุญาต" defaultValue={params.licenseType ?? ""} className={`${inputCls} w-auto flex-[1_1_10rem] sm:flex-none`}>
          <option value="">ทุกระดับใบอนุญาต</option>
          {LICENSE_TYPES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="recordType" aria-label="ประเภทการได้มา" defaultValue={params.recordType ?? ""} className={`${inputCls} w-auto flex-[1_1_10rem] sm:flex-none`}>
          <option value="">ทุกประเภทการได้มา</option>
          {RECORD_TYPES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="residence" aria-label="จังหวัด" defaultValue={params.residence ?? ""} className={`${inputCls} w-auto flex-[1_1_10rem] sm:flex-none`}>
          <option value="">ทุกจังหวัด</option>
          {residences.map((r) => ({ value: r, label: r })).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="status" aria-label="สถานะใบอนุญาต" defaultValue={params.status ?? ""} className={`${inputCls} w-auto flex-[1_1_10rem] sm:flex-none`}>
          <option value="">ทุกสถานะใบอนุญาต</option>
          {LICENSE_STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button type="submit" className={btn.secondary}>
          ค้นหา
        </button>
        {hasFilters && (
          <Link href="/coaches" className={btn.ghost}>
            ล้างตัวกรอง
          </Link>
        )}
      </AutoSubmitForm>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {coaches.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-slate-500">
            {hasFilters ? "ไม่พบผู้ฝึกสอนที่ตรงกับเงื่อนไขที่เลือก" : "ยังไม่มีข้อมูลผู้ฝึกสอน"}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium sm:px-5">ชื่อ-นามสกุล</th>
                  <th className="px-4 py-2.5 font-medium">AFC ID</th>
                  <th className="px-4 py-2.5 font-medium">ติดต่อ</th>
                  <th className="px-4 py-2.5 font-medium">พำนัก</th>
                  <th className="px-4 py-2.5 text-right font-medium sm:px-5">ใบอนุญาต</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coaches.map((coach) => (
                  <tr
                    key={coach.id}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-4 py-2.5 sm:px-5">
                      <Link
                        href={`/coaches/${coach.id}`}
                        className="flex items-center gap-3"
                      >
                        {coach.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={coach.photoUrl}
                            alt=""
                            className="h-7 w-7 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                            {coachInitial(coach)}
                          </div>
                        )}
                        <span className="font-medium text-slate-900 hover:text-indigo-600 hover:underline">
                          {coachName(coach)}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {coach.afcId ?? (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {coach.email ?? coach.telNo ?? (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {coach.residence ?? (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-600 sm:px-5">{coach._count.licenseRecords}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pageCount > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 sm:px-5">
            <Link
              href={pageQuery(safePage - 1)}
              aria-disabled={safePage === 0}
              className={`inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 ${
                safePage === 0 ? "pointer-events-none opacity-40" : "hover:bg-slate-50"
              }`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              ก่อนหน้า
            </Link>
            <span className="text-xs text-slate-500">
              {(safePage * PAGE_SIZE + 1).toLocaleString()}–{Math.min((safePage + 1) * PAGE_SIZE, total).toLocaleString()} จาก {total.toLocaleString()} · หน้า {safePage + 1}/{pageCount}
            </span>
            <Link
              href={pageQuery(safePage + 1)}
              aria-disabled={safePage >= pageCount - 1}
              className={`inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 ${
                safePage >= pageCount - 1
                  ? "pointer-events-none opacity-40"
                  : "hover:bg-slate-50"
              }`}
            >
              ถัดไป
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* นำเข้า CSV: ใช้นานๆ ครั้ง → พับไว้ท้ายหน้า (เดิมอยู่เหนือรายชื่อ ดันรายชื่อลงไป) */}
      {isAdmin && (
        <details className="group rounded-xl border border-slate-200 bg-white">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-sm font-medium text-slate-700 hover:text-slate-900">
            <Upload className="h-4 w-4 text-slate-400" />
            นำเข้าข้อมูลผู้ฝึกสอนจากไฟล์ CSV
            <ChevronRight className="ml-auto h-4 w-4 text-slate-400 transition-transform group-open:rotate-90" />
          </summary>
          <form action={importCoachesCsv} className="flex flex-wrap items-center gap-3 border-t border-slate-200 p-5">
            <label className="min-w-0 flex-[1_1_18rem]">
              <ThaiFileInput name="file" accept=".csv,text/csv" required />
            </label>
            <button
              type="submit"
              className={btn.primary}
            >
              <Upload className="h-4 w-4" />
              นำเข้าข้อมูล
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download endpoint, not a page route */}
            <a
              href="/coaches/import/template"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              ดาวน์โหลดเทมเพลต CSV
            </a>
          </form>
        </details>
      )}
    </div>
  );
}
