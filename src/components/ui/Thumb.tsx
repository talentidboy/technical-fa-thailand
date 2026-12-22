import { getImageProps } from "next/image";

// รูปที่ผู้ใช้อัปโหลด (โลโก้ทีม / รูปคน) ในช่องเล็ก — ส่งรูปย่อขนาดพอดีช่อง (คมบนจอ 2x) แทนไฟล์ต้นฉบับ
// ใช้แทน <img> ได้ตรงๆ: width/height = ขนาดช่องที่แสดง (px) · หน้าตาคุมด้วย className เหมือนเดิม
// ที่อยู่อื่นที่ตัวย่อรูปของเว็บไม่รองรับ (ลิงก์ภายนอก / ภาพตัวอย่างก่อนอัปโหลด blob:, data:) แสดงรูปเดิมตามปกติ — next/image จะพังทั้งหน้าถ้าเจอโดเมนที่ไม่ได้อนุญาต
// รายชื่อต้องตรงกับ images.remotePatterns ใน next.config.ts
const RESIZABLE = /^https:\/\/(res\.cloudinary\.com|rgqahrqwxwhaechiodzf\.supabase\.co)\//;

type Props = Omit<React.ComponentPropsWithoutRef<"img">, "src" | "alt" | "width" | "height" | "srcSet"> & { src: string; alt: string; width: number; height: number };

export function Thumb({ src, alt, width, height, loading = "eager", decoding = "async", ...rest }: Props) {
  if (!RESIZABLE.test(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} width={width} height={height} loading={loading} decoding={decoding} {...rest} />;
  }
  const { props } = getImageProps({ src, alt, width, height, loading, decoding });
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img {...props} {...rest} />;
}
