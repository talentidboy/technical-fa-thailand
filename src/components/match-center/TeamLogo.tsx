import Image from "next/image";

// โลโก้จาก media.api-sports.io — เป็นภาพเล็ก ไม่ต้องผ่านตัวย่อภาพของ Vercel (ประหยัดโควตา)
export function TeamLogo({ src, size }: { src: string | null; size: number }) {
  if (!src) return <span aria-hidden className="flex-none rounded-full bg-white/10" style={{ width: size, height: size }} />;
  return <Image src={src} alt="" width={size} height={size} unoptimized className="flex-none object-contain" style={{ width: size, height: size }} />;
}
