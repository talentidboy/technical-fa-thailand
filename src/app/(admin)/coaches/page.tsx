import { canManage } from "@/lib/auth/permissions";
import { coachName, coachInitial } from "@/lib/coach/name";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createCoach } from "./actions";
import { importCoachesCsv } from "./import/actions";
import { getCurrentUser, requireArea } from "@/lib/auth";
import { Search, ChevronRight, ChevronLeft, Download, Upload } from "lucide-react";
import { Chip, PageHeader, btn, inputCls } from "@/components/admin/ui";
import { getLicenseStatus, LICENSE_STATUS_STYLES } from "@/lib/license/status";
import { getHighestCoreLevel } from "@/lib/license/rank";
import { currentLicenseRecords } from "@/lib/license/renewal";
import { AutoSubmitForm } from "@/components/ui/AutoSubmitForm";
import { ThaiFileInput } from "@/components/ui/ThaiInputs";
import { AddCoachModal } from "@/components/coach/AddCoachModal";
import {
  LICENSE_TYPES,
  RECORD_TYPES,
  LICENSE_STATUS_OPTIONS,
  labelFor,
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
      include: { licenseRecords: { select: { id: true, coachId: true, licenseType: true, expireDate: true, issueDate: true } } },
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
        <div className="relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-adm-faint" />
          <input type="text" name="q" aria-label="ค้นหา" defaultValue={params.q} placeholder="ค้นหาชื่อ, AFC ID, จังหวัด, อีเมล" className={`${inputCls} pl-10!`} />
        </div>
        <select name="licenseType" aria-label="ระดับใบอนุญาต" defaultValue={params.licenseType ?? ""} className={`${inputCls} w-auto! flex-[1_1_10rem] sm:flex-none`}>
          <option value="">ทุกระดับใบอนุญาต</option>
          {LICENSE_TYPES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="recordType" aria-label="ประเภทการได้มา" defaultValue={params.recordType ?? ""} className={`${inputCls} w-auto! flex-[1_1_10rem] sm:flex-none`}>
          <option value="">ทุกประเภทการได้มา</option>
          {RECORD_TYPES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="residence" aria-label="จังหวัด" defaultValue={params.residence ?? ""} className={`${inputCls} w-auto! flex-[1_1_10rem] sm:flex-none`}>
          <option value="">ทุกจังหวัด</option>
          {residences.map((r) => ({ value: r, label: r })).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="status" aria-label="สถานะใบอนุญาต" defaultValue={params.status ?? ""} className={`${inputCls} w-auto! flex-[1_1_10rem] sm:flex-none`}>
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

      <div className="overflow-hidden rounded-2xl bg-white shadow-adm">
        {coaches.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-slate-500">
            {hasFilters ? "ไม่พบผู้ฝึกสอนที่ตรงกับเงื่อนไขที่เลือก" : "ยังไม่มีข้อมูลผู้ฝึกสอน"}
          </p>
        ) : (
          <ul className="divide-y divide-adm-line">
            {coaches.map((coach) => {
              const level = getHighestCoreLevel(coach.licenseRecords);
              const current = currentLicenseRecords(coach.licenseRecords);
              const main = current.find((r) => r.licenseType === level) ?? current[0];
              const status = main ? getLicenseStatus(main.expireDate) : null;
              return (
                <li key={coach.id}>
                  <Link href={`/coaches/${coach.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-adm-bg sm:px-6">
                    {coach.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={coach.photoUrl} alt="" loading="lazy" className="h-12 w-12 flex-none rounded-xl object-cover" />
                    ) : (
                      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-adm-bg text-lg font-medium text-adm-soft">{coachInitial(coach)}</span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{coachName(coach)}</span>
                      <span className="block truncate text-sm text-adm-soft">{[coach.afcId ? `AFC ID ${coach.afcId}` : null, coach.residence, coach.telNo ?? coach.email].filter(Boolean).join(" · ") || "ยังไม่มีข้อมูลติดต่อ"}</span>
                    </span>
                    <span className="flex flex-none flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                      {status && status !== "unknown" && <Chip tone={status === "active" ? "good" : status === "expiring" ? "warn" : "bad"}>{LICENSE_STATUS_STYLES[status].label}</Chip>}
                      <span className="w-20 text-right text-[15px] font-semibold">{main ? `ระดับ ${labelFor(LICENSE_TYPES, main.licenseType)}` : <span className="font-normal text-adm-faint">ไม่มีใบ</span>}</span>
                    </span>
                    <ChevronRight className="hidden h-4 w-4 flex-none text-adm-faint sm:block" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {pageCount > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5 sm:px-5">
            <Link
              href={pageQuery(safePage - 1)}
              aria-disabled={safePage === 0}
              className={`${btn.small} ${safePage === 0 ? "pointer-events-none opacity-40" : ""}`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              ก่อนหน้า
            </Link>
            <span className="text-sm text-adm-soft">
              {(safePage * PAGE_SIZE + 1).toLocaleString()}–{Math.min((safePage + 1) * PAGE_SIZE, total).toLocaleString()} จาก {total.toLocaleString()} · หน้า {safePage + 1}/{pageCount}
            </span>
            <Link
              href={pageQuery(safePage + 1)}
              aria-disabled={safePage >= pageCount - 1}
              className={`${btn.small} ${safePage >= pageCount - 1 ? "pointer-events-none opacity-40" : ""}`}
            >
              ถัดไป
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* นำเข้า CSV: ใช้นานๆ ครั้ง → พับไว้ท้ายหน้า (เดิมอยู่เหนือรายชื่อ ดันรายชื่อลงไป) */}
      {isAdmin && (
        <details className="group rounded-2xl bg-white shadow-adm">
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
