import type { Metadata, Viewport } from "next";
import { Anuphan, JetBrains_Mono } from "next/font/google";
import { RoleProvider } from "@/context/RoleContext";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import "./globals.css";

const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "LocalOps AI — ผู้ช่วยปฏิบัติการพื้นที่และบริการประชาชน 3 ภาษา (TH/EN/ZH)",
  description:
    "ผู้ช่วย AI 3 ภาษาที่ใช้ได้ทุกพื้นที่ (ทั่วไทย เชียงใหม่ และ ม.แม่โจ้) สแกนป้ายไทยเป็น Checklist + ปฏิทิน .ics / Google Calendar พร้อมแผนที่เช็กเวลาเปิด-ปิดสด UTC+7",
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
    <html lang="th" className={`${anuphan.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-dvh overflow-x-hidden bg-[var(--paper)] text-[var(--ink)]">
        <RoleProvider>
          <div className="flex min-h-dvh w-full flex-col">
            <Header />
            <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-24 md:px-6 md:pt-6 md:pb-12">
              {children}
            </main>
            <BottomNav />
          </div>
        </RoleProvider>
      </body>
    </html>
  );
}
