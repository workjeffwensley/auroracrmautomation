import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AuroraCRM",
  description: "Aurora-themed customer relationship management",
};

import Sidebar from "./sidebar";
import PreviewBanner from "./preview-banner";
import { isPreviewMode } from "../src/lib/preview";

export default function RootLayout({ children }: LayoutProps<"/">) {
  const preview = isPreviewMode();
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="flex min-h-screen flex-1">
          <Sidebar />
          <main className="flex flex-1 flex-col">
            {preview && <PreviewBanner />}
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
