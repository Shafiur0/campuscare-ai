import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Navbar from "@/components/Navbar";
import StudentChatbot from "@/components/StudentChatbot";
import { CAMPUS_CONFIG } from "@/lib/campus-config";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${CAMPUS_CONFIG.brand} — Smart Campus Helpdesk & Issue Tracker`,
  description: CAMPUS_CONFIG.subtitle,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#05080d] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-100">
        <Navbar />
        <main className="flex-1">{children}</main>
        <StudentChatbot mode="floating" />
      </body>
    </html>
  );
}
