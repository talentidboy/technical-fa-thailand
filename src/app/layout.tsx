import type { Metadata } from "next";
import { fatCompactFont, fatFont, thaiFont } from "@/components/typefaces/site";
import "./globals.css";
import { WebVitals } from "@/components/WebVitals";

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
    <html lang="th" className={`h-full antialiased ${thaiFont.variable} ${fatFont.variable} ${fatCompactFont.variable}`}>
      <body className="h-full bg-slate-50 text-slate-900">
        <WebVitals />
        {children}
      </body>
    </html>
  );
}
