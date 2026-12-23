import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { signViaLink } from "@/app/(admin)/signatures/actions";
import { ResultForm } from "@/components/ui/ResultForm";
import { SignaturePad } from "@/components/course/SignaturePad";
import { BrandLogo } from "@/components/brand/BrandLogo";

export const metadata = { title: "ลงลายเซ็นใบประกาศ | FA Thailand", robots: { index: false, follow: false } };

// เจ้าของลายเซ็นเปิดลิงก์ที่เจ้าหน้าที่ส่งให้ แล้วเซ็นเองบนมือถือ — ลิงก์ใช้ได้ครั้งเดียว ภายใน 7 วัน
export default async function SignPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await prisma.certificateSignature.findUnique({ where: { signToken: token } });
  if (!row || !row.signTokenExpiresAt || row.signTokenExpiresAt < new Date()) notFound();

  return (
    <div className="min-h-screen bg-adm-bg text-adm-ink">
      <header className="bg-[#031a2c]">
        <div className="mx-auto flex h-16 max-w-xl items-center gap-3 px-5">
          <BrandLogo tone="white" className="h-9" />
          <span className="border-l border-white/20 pl-3 text-[15px] text-white/80">ศูนย์อบรมผู้ฝึกสอน</span>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-5 py-10">
        <h1 className="normal-case text-2xl font-semibold text-adm-ink">ลงลายเซ็นสำหรับใบประกาศผู้ฝึกสอน</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-adm-soft">
          ลายเซ็นนี้จะพิมพ์บน Diploma และ Licence ของผู้ฝึกสอนที่ผ่านการอบรม สมาคมกีฬาฟุตบอลแห่งประเทศไทย ในตำแหน่งด้านล่าง
        </p>
        <dl className="mt-6 grid grid-cols-[6rem_1fr] gap-y-2 rounded-2xl bg-white shadow-adm px-5 py-4 text-[15px]">
          <dt className="text-adm-soft">ชื่อ</dt>
          <dd className="font-semibold text-adm-ink">
            {row.name}
            {row.nameTh ? <span className="font-normal text-adm-soft"> ({row.nameTh})</span> : null}
          </dd>
          <dt className="text-adm-soft">ตำแหน่ง</dt>
          <dd className="text-adm-ink">{row.title}</dd>
        </dl>

        <ResultForm action={signViaLink} successText="บันทึกลายเซ็นแล้ว ขอบคุณครับ — ปิดหน้านี้ได้เลย" className="mt-8 space-y-5">
          <input type="hidden" name="token" value={token} />
          <SignaturePad allowUpload={false} />
          <label className="flex items-start gap-3 text-[15px] text-adm-ink">
            <input type="checkbox" name="confirm" required className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#04223a]" />
            ข้าพเจ้ายืนยันว่าเป็นลายเซ็นของข้าพเจ้า และยินยอมให้ใช้บนใบประกาศผู้ฝึกสอนของสมาคมฯ
          </label>
          <button className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-adm-blue text-base font-medium text-white hover:bg-adm-blue-dark">บันทึกลายเซ็น</button>
        </ResultForm>
      </main>
    </div>
  );
}
