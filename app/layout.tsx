import type { Metadata, Viewport } from "next";
import "./globals.css";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "LifeLens",
  description: "Personal AI-powered life reflection and journaling",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "LifeLens",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fbf9f4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body
        className="min-h-full"
        style={{ background: "var(--ll-background)", color: "var(--ll-on-surface)" }}
      >
        <Sidebar />
        <div className="flex flex-col min-h-screen md:pl-56">
          <TopBar />
          <main className="flex-1 flex flex-col ll-main-padding">{children}</main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
