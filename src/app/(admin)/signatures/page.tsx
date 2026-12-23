import { canManage } from "@/lib/auth/permissions";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { thaiDate, todayThai } from "@/lib/license/renewal";
import { DEFAULT_SIGNATORIES, SLOT_LABEL, currentSigners } from "@/lib/license/signatures";
import { toDateInput } from "@/lib/course/workflow";
import { cancelSignLink, deleteSignature, renewSignLink, updateSignature } from "./actions";
import { ModalTrigger } from "@/components/ui/Modal";
import { ResultForm } from "@/components/ui/ResultForm";
import { CopyLinkButton } from "@/components/course/CopyLinkButton";
import { AddSignatureForm } from "@/components/course/AddSignatureForm";
import { Chip, FieldLabel, PageHeader, SectionTitle, btn, inputCls } from "@/components/admin/ui";
import { FileText, Plus } from "lucide-react";

export const metadata = { title: "ลายเซ็นใบประกาศ | ศูนย์อบรมผู้ฝึกสอน" };

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }) : "–");

// ลายเซ็น 3 ตำแหน่งบนใบประกาศ (Diploma / Licence ทุกระดับ) — ใส่ชื่อว่าเป็นลายเซ็นของใคร แล้วให้เจ้าของเซ็นเอง
// (เซ็นบนจอนี้ · อัปโหลดรูป · ส่งลิงก์ให้เซ็นบนมือถือ) · ใบที่ออกวันไหนใช้ลายเซ็นที่มีผล ณ วันนั้น
export default async function SignaturesPage() {
  const user = await getCurrentUser();
  if (!user || !canManage(user, "coach")) redirect("/dashboard");
  const now = new Date();
  const today = todayThai(now);
  const [current, rows] = await Promise.all([
    currentSigners(thaiDate(today)!),
    prisma.certificateSignature.findMany({
      orderBy: [{ slot: "asc" }, { effectiveFrom: "desc" }, { id: "desc" }],
      select: { id: true, slot: true, title: true, name: true, nameTh: true, effectiveFrom: true, imageData: false, signedAt: true, signedVia: true, signToken: true, signTokenExpiresAt: true, createdBy: true },
    }),
  ]);
  const withImage = new Set(
    (await prisma.certificateSignature.findMany({ where: { imageData: { not: null } }, select: { id: true } })).map((r) => r.id),
  );
  const currentIds = new Set(current.map((c) => c.id).filter(Boolean));

  const statusOf = (r: (typeof rows)[number]) => {
    if (!withImage.has(r.id)) {
      if (r.signToken && r.signTokenExpiresAt && r.signTokenExpiresAt > now) return { label: `รอเจ้าของเซ็น · ลิงก์ใช้ได้ถึง ${fmt(r.signTokenExpiresAt)}`, tone: "warn" as const };
      return { label: "ลิงก์หมดอายุ ยังไม่ได้เซ็น", tone: "bad" as const };
    }
    if (currentIds.has(r.id)) return { label: "ใช้อยู่", tone: "good" as const };
    if (r.effectiveFrom > now) return { label: `เริ่มใช้ ${fmt(r.effectiveFrom)}`, tone: "navy" as const };
    return { label: "เลิกใช้แล้ว (ใบที่ออกก่อนหน้ายังใช้)", tone: "neutral" as const };
  };

  const slots = DEFAULT_SIGNATORIES.map((d) => ({ slot: d.slot, label: SLOT_LABEL[d.slot], title: current.find((c) => c.slot === d.slot)?.title ?? d.title }));

  return (
    <div className="space-y-10">
      <PageHeader
        title="ลายเซ็นใบประกาศ"
        description="ลายเซ็น 3 ตำแหน่งบน Diploma และ Licence ทุกระดับ — ใส่ชื่อว่าเป็นลายเซ็นของใคร แล้วให้เจ้าของเซ็นเอง ใบที่ออกไปแล้วยังใช้ลายเซ็นตามวันที่ออกใบเสมอ"
        actions={
          <>
            <a href={`/signatures/preview?date=${today}`} target="_blank" rel="noreferrer" className={btn.secondary}>
              <FileText className="h-4 w-4" />
              ใบประกาศตัวอย่าง
            </a>
            <ModalTrigger
              label="เพิ่มลายเซ็น"
              buttonClassName={btn.primary}
              buttonContent={
                <>
                  <Plus className="h-4 w-4" />
                  เพิ่มลายเซ็น
                </>
              }
            >
              <AddSignatureForm slots={slots} today={today} />
            </ModalTrigger>
          </>
        }
      />

      <section>
        <SectionTitle aside={`ใบที่ออกวันนี้ (${fmt(now)})`}>ลายเซ็นที่ใช้อยู่</SectionTitle>
        <div className="grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-3">
          {current.map((c) => (
            <div key={c.slot} className="flex flex-col items-center bg-white px-6 pb-6 pt-5 text-center">
              <span className="self-start text-[13px] text-slate-400">{SLOT_LABEL[c.slot]}</span>
              <p className="mt-2 text-sm font-semibold text-slate-700">{c.title}</p>
              <div className="mt-3 flex h-20 w-full items-end justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={`/signatures/image/${c.id ?? `default-${c.slot}`}`} alt={`ลายเซ็น ${c.name}`} className="max-h-full max-w-[85%] object-contain" />
              </div>
              <span className="mt-1 h-px w-40 bg-slate-400" />
              <p className="mt-2 text-sm font-semibold text-slate-900">{c.name}</p>
              {c.nameTh && <p className="text-[13px] text-slate-500">{c.nameTh}</p>}
              {c.builtIn && <p className="mt-2 text-[13px] text-slate-400">ลายเซ็นเดิมของระบบ</p>}
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle aside={`${rows.length} รายการ`}>ลายเซ็นทั้งหมดในระบบ</SectionTitle>
        {rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
            ยังไม่มีลายเซ็นที่เพิ่มเอง — ตอนนี้ใบประกาศใช้ลายเซ็นเดิมของระบบทั้ง 3 ช่อง
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl bg-white shadow-adm">
            {rows.map((r) => {
              const st = statusOf(r);
              const linkLive = r.signToken && r.signTokenExpiresAt && r.signTokenExpiresAt > now;
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-4">
                  <div className="flex h-14 w-36 flex-none items-center justify-center rounded-md border border-slate-100 bg-slate-50/60">
                    {withImage.has(r.id) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img loading="lazy" decoding="async" src={`/signatures/image/${r.id}`} alt="" className="max-h-12 max-w-32 object-contain" />
                    ) : (
                      <span className="text-[13px] text-slate-400">ยังไม่ได้เซ็น</span>
                    )}
                  </div>
                  <div className="min-w-48 flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {r.name} <span className="font-normal text-slate-500">· {r.title}</span>
                    </p>
                    <p className="text-[13px] text-slate-500">
                      {SLOT_LABEL[r.slot]} · ใช้กับใบที่ออกตั้งแต่ {fmt(r.effectiveFrom)}
                      {r.nameTh ? ` · ${r.nameTh}` : ""}
                      {r.signedAt ? ` · เซ็น${r.signedVia === "LINK" ? "ผ่านลิงก์" : r.signedVia === "UPLOAD" ? "โดยอัปโหลดรูป" : "บนจอ"} ${fmt(r.signedAt)}` : ""}
                    </p>
                  </div>
                  <Chip tone={st.tone}>{st.label}</Chip>
                  <div className="flex flex-wrap items-center gap-2">
                    {linkLive && <CopyLinkButton path={`/sign/${r.signToken}`} label="คัดลอกลิงก์ให้เซ็น" className={btn.small} />}
                    {linkLive ? (
                      <ResultForm action={cancelSignLink} quiet>
                        <input type="hidden" name="id" value={r.id} />
                        <button className={btn.small}>ยกเลิกลิงก์</button>
                      </ResultForm>
                    ) : (
                      <ResultForm action={renewSignLink} quiet>
                        <input type="hidden" name="id" value={r.id} />
                        <button className={btn.small}>{withImage.has(r.id) ? "ส่งลิงก์ให้เซ็นใหม่" : "สร้างลิงก์ใหม่"}</button>
                      </ResultForm>
                    )}
                    <ModalTrigger label={`แก้ไขลายเซ็น ${r.name}`} buttonClassName={btn.small} buttonContent="แก้ไข">
                      <ResultForm action={updateSignature} className="space-y-5">
                        <input type="hidden" name="id" value={r.id} />
                        <div className="grid gap-5 sm:grid-cols-2">
                          <FieldLabel label="ตำแหน่ง (อังกฤษ)" required>
                            <input name="title" defaultValue={r.title} required className={inputCls} />
                          </FieldLabel>
                          <FieldLabel label="ชื่อ (อังกฤษ)" required>
                            <input name="name" defaultValue={r.name} required className={inputCls} />
                          </FieldLabel>
                          <FieldLabel label="ชื่อภาษาไทย">
                            <input name="nameTh" defaultValue={r.nameTh ?? ""} className={inputCls} />
                          </FieldLabel>
                          <FieldLabel label="ใช้กับใบที่ออกตั้งแต่วันที่" required>
                            <input name="effectiveFrom" type="date" defaultValue={toDateInput(r.effectiveFrom)} required className={inputCls} />
                          </FieldLabel>
                        </div>
                        <button className={btn.primary}>บันทึก</button>
                      </ResultForm>
                    </ModalTrigger>
                    <ModalTrigger label={`ลบลายเซ็น ${r.name}`} buttonClassName={btn.smallDanger} buttonContent="ลบ">
                      <ResultForm action={deleteSignature} className="space-y-4">
                        <input type="hidden" name="id" value={r.id} />
                        <p className="text-sm text-slate-600">
                          ลบลายเซ็นของ {r.name} — ใบประกาศที่ดาวน์โหลดหลังจากนี้ (รวมใบที่ออกไปแล้วในช่วงที่ใช้ลายเซ็นนี้) จะใช้ลายเซ็นก่อนหน้าของช่องนี้แทน
                        </p>
                        <button className={btn.dangerSolid}>ยืนยันลบ</button>
                      </ResultForm>
                    </ModalTrigger>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="max-w-3xl text-sm leading-relaxed text-slate-500">
        <SectionTitle>หลักการ</SectionTitle>
        <ul className="list-disc space-y-1 pl-5">
          <li>ลายเซ็นต้องเป็นของเจ้าของจริง: ให้เจ้าของเซ็นบนจอ อัปโหลดรูปลายเซ็นของเจ้าของ หรือส่งลิงก์ให้เจ้าของเปิดเซ็นบนมือถือเอง</li>
          <li>เปลี่ยนผู้ดำรงตำแหน่ง: เพิ่มลายเซ็นใหม่ในช่องเดิมแล้วตั้งวันที่เริ่มใช้ — ใบที่ออกก่อนวันนั้นยังใช้ลายเซ็นเดิม</li>
          <li>รูปลายเซ็นเก็บในฐานข้อมูล ไม่อยู่ในที่เก็บไฟล์สาธารณะ เปิดดูได้เฉพาะผู้ดูแลระบบ</li>
        </ul>
      </section>
    </div>
  );
}
