import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai, Prompt } from "next/font/google";
import { RoleProvider } from "@/context/RoleContext";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans-thai",
});

const prompt = Prompt({
  subsets: ["thai", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-prompt",
});

export const metadata: Metadata = {
  title: "MJU Buddy — ผู้ช่วย AI ประจำมหาวิทยาลัยแม่โจ้",
  description:
    "ผู้ช่วยอัจฉริยะประจำมหาวิทยาลัยแม่โจ้สำหรับนักศึกษา บุคลากร และผู้มาติดต่อ รองรับภาษาเหนือ (คำเมือง) ถ่ายภาพอ่านเอกสาร และแผนที่รถราง",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#006837",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${notoSansThai.variable} ${prompt.variable}`}>
      <body className="min-h-dvh">
        <RoleProvider>
          <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#F8FAFC] shadow-lg">
            <Header />
            <main className="flex-1 pb-[72px]">{children}</main>
            <BottomNav />
          </div>
        </RoleProvider>
      </body>
    </html>
  );
}
