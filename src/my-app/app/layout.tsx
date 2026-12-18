import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { ToastHost } from "@/components/Toast";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-inter" });
const space = Space_Grotesk({ subsets: ["latin", "vietnamese"], variable: "--font-space" });

export const metadata: Metadata = {
  title: "FitLife Hub - Nhân viên bán hàng",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${inter.variable} ${space.variable}`}>
      <body>
        {children}
        <ToastHost />
      </body>
    </html>
  );
}
