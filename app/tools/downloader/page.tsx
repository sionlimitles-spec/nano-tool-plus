import type { Metadata } from "next";
import { DownloaderView } from "@/components/downloader/downloader-view";

export const metadata: Metadata = {
  title: "Media Downloader",
  description:
    "Tempel satu tautan, platform dikenali otomatis. Preview, pilihan format, dan riwayat unduhan tersimpan di perangkat.",
};

export default function DownloaderPage() {
  return <DownloaderView />;
}
