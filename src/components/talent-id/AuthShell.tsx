import Image from "next/image";
import { CheckCircle2 } from "lucide-react";
import { talentIdBg } from "@/lib/section-images";
import { Emblem, goldText, tf } from "./TidUi";
import fx from "./tid.module.css";

// โครงหน้าเข้าสู่ระบบ / สมัครบัญชีนักกีฬา: ภาพจริงด้านซ้าย (จอใหญ่) · ฟอร์มด้านขวา
export function AuthShell({ eyebrow, title, desc, wide = false, children }: { eyebrow: string; title: string; desc?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <aside className="relative isolate hidden overflow-hidden lg:sticky lg:top-16 lg:block lg:h-[calc(100svh-4rem)]">
        <Image src={talentIdBg} alt="" fill priority placeholder="blur" sizes="45vw" className={`${fx.kenburns} -z-20 object-cover object-[60%_40%]`} />
        <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#08090a] via-[#08090a]/55 to-[#08090a]/20" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-transparent to-[#08090a]" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(115deg,transparent_0_22px,rgb(255_255_255/0.03)_22px_23px)]" />
        <div className="absolute inset-x-10 bottom-12">
          <Emblem className="h-14 w-14" />
          <p className={`${tf} mt-5 text-5xl font-bold leading-[1.05] tracking-tight xl:text-6xl`}>
            เส้นทางสู่
            <br />
            <span className={goldText}>ทีมชาติไทย</span>
          </p>
          <ul className="mt-6 space-y-2 text-sm text-[#d5dadb]">
            {["Player ID ถาวร ใช้ได้ทุกอีเวนต์", "รู้ทีม เบอร์ และเลข 3 หลักก่อนวันคัดเลือก", "QR ลงทะเบียนหน้างานในไม่กี่วินาที"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#f2c62e]" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="relative isolate flex justify-center px-4 py-12 sm:px-8 lg:items-center lg:py-16">
        <span aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_10%,rgb(242_198_46/0.12),transparent_50%)]" />
        <div className={`${fx.rise} w-full ${wide ? "max-w-2xl" : "max-w-md"}`}>
          <p className={`${tf} text-xs font-bold tracking-[0.28em] text-[#f2c62e]`}>{eyebrow}</p>
          <h1 className={`${tf} mt-3 text-4xl font-bold leading-tight tracking-tight sm:text-5xl`}>{title}</h1>
          {desc && <p className="mt-3 leading-relaxed text-[#a9b1b4]">{desc}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
