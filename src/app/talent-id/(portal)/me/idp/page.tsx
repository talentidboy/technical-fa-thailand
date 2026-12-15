import Link from "next/link";
import { CheckCheck, FileDown, Send } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePlayer } from "@/lib/talent-id/data";
import { IdpPlayerForm } from "@/components/talent-id/IdpPlayerForm";
import { IdpReport } from "@/components/talent-id/IdpReport";
import { Callout, Empty, PageHead, T } from "@/components/talent-id/TidUi";
import { thDate } from "@/lib/talent-id/constants";
import { currentSeason, isIdpStatus, playerProgress, type IdpData } from "@/lib/talent-id/idp";

export const metadata = { title: "IDP แผนพัฒนาตัวเอง — Talent ID" };

// เครื่องมือ IDP ของนักกีฬา: กรอก 4 ขั้น (เฉพาะส่วน IDP ไม่ถามข้อมูลส่วนตัวซ้ำ) (บันทึกร่างได้ทุกขั้น) → ส่งให้โค้ช → โค้ชตรวจและวางแผนพัฒนา แล้วนักกีฬาเห็นแผนในหน้านี้
export default async function MyIdp() {
  const { user, player } = await requirePlayer();
  if (!player) return <Empty>ไม่พบโปรไฟล์นักกีฬาของบัญชี {user.email} — ติดต่อสมาคมฯ</Empty>;
  const season = currentSeason();
  const idps = await prisma.talentIdp.findMany({ where: { playerId: player.id }, orderBy: { season: "desc" } });
  const idp = idps.find((i) => i.season === season) ?? null;
  const status = idp && isIdpStatus(idp.status) ? idp.status : null;
  const data = (idp?.data ?? {}) as IdpData;
  const progress = playerProgress(data);
  const past = idps.filter((i) => i.season !== season);

  return (
    <>
      <PageHead
        title="IDP แผนพัฒนาตัวเอง"
        desc={`ปี ${season} · เล่าเรื่องตัวเอง ตั้งเป้าหมาย และประเมินตนเอง แล้วส่งให้โค้ช — โค้ชจะวางแผนพัฒนาให้คุณ · ข้อมูลส่วนตัวใช้จากโปรไฟล์ ไม่ต้องกรอกซ้ำ`}
        action={
          idp ? (
            <Link href="/talent-id/me/idp/print" className={T.btn2}>
              <FileDown className="h-4 w-4" /> ดูเอกสาร / บันทึกเป็น PDF
            </Link>
          ) : undefined
        }
      />

      {status === "REVIEWED" ? (
        <>
          <Callout className="mb-6 flex items-start gap-3">
            <CheckCheck className="mt-0.5 h-5 w-5 flex-none text-tid-gold-ink" />
            <span>
              <b>โค้ชตรวจแล้ว{idp?.reviewedAt ? ` เมื่อ ${thDate(idp.reviewedAt)}` : ""}</b> — ด้านล่างคือ IDP ของคุณพร้อมแผนพัฒนาจากโค้ช ถ้าต้องการแก้คำตอบ ติดต่อเจ้าหน้าที่ให้เปิดแก้ไข
            </span>
          </Callout>
          <div className="overflow-x-auto rounded-xl border border-tid-line bg-white p-4 sm:p-8">
            <div className="min-w-[640px]">
              <IdpReport row={{ player, idp: { ...idp!, status: "REVIEWED", data }, progress }} season={season} audience="player" />
            </div>
          </div>
        </>
      ) : (
        <>
          {status === "SUBMITTED" ? (
            <Callout className="mb-6 flex items-start gap-3">
              <Send className="mt-0.5 h-5 w-5 flex-none text-tid-gold-ink" />
              <span>
                <b>ส่งให้โค้ชแล้ว{idp?.submittedAt ? ` เมื่อ ${thDate(idp.submittedAt)}` : ""}</b> — ยังแก้ไขและส่งอีกครั้งได้จนกว่าโค้ชจะตรวจ
              </span>
            </Callout>
          ) : idp ? (
            <p className="mb-6 text-sm text-tid-muted">
              บันทึกร่างไว้แล้ว · กรอกช่องหลักแล้ว {progress.done} จาก {progress.total} ช่อง · ยังไม่ได้ส่งให้โค้ช
            </p>
          ) : null}
          <IdpPlayerForm data={data} submitted={status === "SUBMITTED"} />
        </>
      )}

      {past.length > 0 && (
        <p className="mt-8 text-sm text-tid-muted">
          IDP ปีก่อน:{" "}
          {past.map((p, i) => (
            <span key={p.id}>
              {i > 0 && " · "}
              <Link href={`/talent-id/me/idp/print?season=${p.season}`} className="font-semibold text-tid-text hover:text-tid-gold-ink">
                ปี {p.season}
              </Link>
            </span>
          ))}
        </p>
      )}
    </>
  );
}
