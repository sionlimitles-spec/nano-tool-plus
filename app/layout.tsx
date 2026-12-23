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

/** Terapkan tema tersimpan sebelum paint pertama supaya tidak ada kilatan. */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('ntp:theme');if(t!=='light'&&t!=='dark'){t='dark';}var r=document.documentElement;r.dataset.theme=t;r.style.colorScheme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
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
