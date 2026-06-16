import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";

const noto = Noto_Sans_Thai({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "ระบบยืม-คืนครุภัณฑ์",
  description: "ระบบบันทึกการยืม-คืนครุภัณฑ์",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="h-full">
      <body className={`${noto.className} min-h-full bg-gray-50`}>{children}</body>
    </html>
  );
}
