import type { Metadata } from "next";
import "@fontsource/noto-sans-thai/400.css";
import "@fontsource/noto-sans-thai/500.css";
import "@fontsource/noto-sans-thai/600.css";
import "@fontsource/noto-sans-thai/700.css";
import "./globals.css";
import { OfficialPartners } from "@/components/OfficialPartners";

export const metadata: Metadata = {
  title: "FA Thailand Technical",
  description: "ระบบงานเทคนิคของสมาคมกีฬาฟุตบอลแห่งประเทศไทย",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="h-full bg-slate-50 text-slate-900">
        {children}
        {/* แถบผู้สนับสนุน — ท้ายสุดเฉพาะหน้าที่ไม่มีท้ายเว็บ (หน้าที่มีท้ายเว็บวางไว้เหนือ footer แล้ว ชุดนี้ถูกซ่อน) */}
        <OfficialPartners global />
      </body>
    </html>
  );
}
