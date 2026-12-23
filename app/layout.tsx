import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { BottomNav } from "@/components/bottom-nav";
import { ToastHost } from "@/components/toast";

export const metadata: Metadata = {
  title: {
    default: "Nano Tool+",
    template: "%s · Nano Tool+",
  },
  description: "Kumpulan alat kecil yang cepat, privat, dan tanpa gangguan.",
  applicationName: "Nano Tool+",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <div className="ambient" aria-hidden />
        <Providers>
          <div className="min-h-dvh pb-[calc(env(safe-area-inset-bottom,0px)+104px)]">{children}</div>
          <BottomNav />
          <ToastHost />
        </Providers>
      </body>
    </html>
  );
}
