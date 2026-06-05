import type { Metadata, Viewport } from "next";
import "./globals.css";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import ServiceWorkerRegistrar from "@/components/ServiceWorkerRegistrar";

export const metadata: Metadata = {
  title: "LifeLens",
  description: "Personal AI-powered life reflection and journaling",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "LifeLens",
    startupImage: [
      // iPhone 15 Pro Max, 14 Pro Max
      { url: "/icons/icon-512.png", media: "(device-width: 430px) and (device-height: 932px)" },
      // iPhone 14, 13, 12
      { url: "/icons/icon-512.png", media: "(device-width: 390px) and (device-height: 844px)" },
      // iPhone SE
      { url: "/icons/icon-512.png", media: "(device-width: 375px) and (device-height: 667px)" },
    ],
  },
  icons: {
    icon: [
      { url: "/favicon.png",       sizes: "32x32",  type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf9f4" },
    { media: "(prefers-color-scheme: dark)",  color: "#fbf9f4" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full overflow-hidden antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
        {/* Explicit apple-touch-icon for older Safari versions */}
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
      </head>
      <body
        className="h-full overflow-hidden"
        style={{ background: "var(--ll-background)", color: "var(--ll-on-surface)" }}
      >
        <ServiceWorkerRegistrar />
        <Sidebar />
        <div className="flex flex-col h-full md:pl-56 overflow-y-auto overscroll-y-none">
          <TopBar />
          <main className="flex-1 flex flex-col ll-main-padding">{children}</main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
