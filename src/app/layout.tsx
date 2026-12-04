import type { Metadata } from "next";
import "./globals.css";
import { siteFont } from "@/components/typefaces/site";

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
    <html lang="th" className={`h-full antialiased ${siteFont.variable}`}>
      <body className="h-full bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
