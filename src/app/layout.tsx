import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PWA } from "@/components/PWA";

export const metadata: Metadata = {
  title: "追い込みタスクOS",
  description: "締切ギリギリの爆発力を最大化する、AI対話型タスクOS",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "追い込みOS" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#05060a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body className="min-h-dvh antialiased">
        {children}
        <PWA />
      </body>
    </html>
  );
}
