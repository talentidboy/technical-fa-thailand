import { requireArea } from "@/lib/auth";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileSpreadsheet, Printer, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { deleteIdp } from "@/app/talent-id/idp-actions";
import { ConfirmSubmit } from "@/components/ui/ConfirmSubmit";
import { IdpStaffForm } from "@/components/talent-id/IdpStaffForm";
import { Callout, Pill, T, tf } from "@/components/talent-id/TidUi";
import { GENDERS, be, fullName, posLabel, thDate } from "@/lib/talent-id/constants";
import { IDP_STATUS, currentSeason, isIdpStatus, playerProgress, type IdpData } from "@/lib/talent-id/idp";

export const metadata = { title: "IDP นักกีฬา — Talent ID" };

// IDP ของนักกีฬา 1 คน (ฝั่งโค้ช/เจ้าหน้าที่) — ยังไม่มีแผน = เริ่มกรอกแทนนักกีฬาได้ (บันทึกครั้งแรกสร้างแผนให้)
export default async function StaffIdp({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ season?: string }> }) {
  await requireArea("talent");
  const code = decodeURIComponent((await params).code).toUpperCase();
  const s = Number((await searchParams).season);
  const season = Number.isInteger(s) && s > 2000 && s < 2100 ? s : currentSeason();
  const p = await prisma.talentPlayer.findUnique({ where: { code }, include: { idps: { orderBy: { season: "desc" } } } });
  if (!p) notFound();
  const idp = p.idps.find((i) => i.season === season) ?? null;
  const status = idp && isIdpStatus(idp.status) ? idp.status : null;
  const data = (idp?.data ?? {}) as IdpData;
  const progress = playerProgress(data);
  const others = p.idps.filter((i) => i.season !== season);
  const q = `season=${season}&p=${p.code}`;

  return (
    <>
      <Link href={`/talent-id/manage/idp?season=${season}`} className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-tid-muted hover:text-tid-gold-ink">
        <ArrowLeft className="h-4 w-4" /> IDP ทั้งหมด
      </Link>

      <header className="mb-6 flex flex-wrap items-center gap-5">
        <div className="relative grid h-24 w-20 flex-none place-items-center overflow-hidden rounded-lg bg-tid-raised text-3xl font-bold text-tid-dim">
          {p.photoUrl ? <Image src={p.photoUrl} alt="" fill sizes="80px" className="object-cover" /> : p.firstName.slice(0, 1)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-tid-muted">
            IDP ปี {season} · Player ID{" "}
            <Link href={`/talent-id/manage/players/${p.code}`} className={`${tf} font-bold text-tid-gold-ink hover:underline`}>
              {p.code}
            </Link>
          </p>
          <h2 className="mt-1 text-2xl font-bold leading-tight">
            {fullName(p)}
            {p.nickname && <span className="ml-2 text-base font-normal text-tid-muted">({p.nickname})</span>}
          </h2>
          <p className="mt-1 text-sm text-tid-muted">
            {GENDERS[p.gender as "M" | "F"]} · ปีเกิด {be(p.birthYear) ?? "—"} · {posLabel(p.position)}
            {p.club ? ` · ${p.club}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            {status ? <Pill tone={IDP_STATUS[status].tone}>{IDP_STATUS[status].label}</Pill> : <Pill tone="slate">ยังไม่เริ่ม</Pill>}
            <span className="text-tid-muted">
              นักกีฬากรอก <b className={tf}>{progress.done}</b>/{progress.total} ช่องหลัก
            </span>
            {idp?.submittedAt && <span className="text-tid-muted">· ส่งเมื่อ {thDate(idp.submittedAt)}</span>}
            {idp?.reviewedAt && (
              <span className="text-tid-muted">
                · ตรวจเมื่อ {thDate(idp.reviewedAt)}
                {idp.reviewedBy ? ` โดย ${idp.reviewedBy}` : ""}
              </span>
            )}
          </div>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Link href={`/talent-id/manage/idp/print?${q}`} target="_blank" className={T.btn}>
            <Printer className="h-4 w-4" /> พิมพ์ / PDF
          </Link>
          <a href={`/talent-id/manage/idp/export?${q}`} className={T.btn2}>
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </a>
        </div>
      </header>

      {!idp && <Callout className="mb-6">นักกีฬายังไม่ได้เริ่มกรอก IDP ปี {season} — กรอกแทนได้ในแท็บคำตอบของนักกีฬา (เช่น จากกระดาษ) แล้วกดบันทึก</Callout>}
      {others.length > 0 && (
        <p className="mb-4 text-sm text-tid-muted">
          IDP ปีอื่น:{" "}
          {others.map((o, i) => (
            <span key={o.id}>
              {i > 0 && " · "}
              <Link href={`/talent-id/manage/idp/${p.code}?season=${o.season}`} className="font-semibold text-tid-text hover:text-tid-gold-ink">
                {o.season}
              </Link>
            </span>
          ))}
        </p>
      )}

      <IdpStaffForm key={`${p.code}-${season}`} code={p.code} season={season} data={data} status={status} />

      {idp && (
        <form action={deleteIdp} className="mt-10 border-t border-tid-line pt-5">
          <input type="hidden" name="id" value={idp.id} />
          <ConfirmSubmit message={`ลบ IDP ปี ${season} ของ ${fullName(p)}? คำตอบและการประเมินทั้งหมดของปีนี้จะหายไป`} className={T.btnDanger}>
            <Trash2 className="h-4 w-4" /> ลบ IDP ปีนี้
          </ConfirmSubmit>
        </form>
      )}
    </>
  );
}
