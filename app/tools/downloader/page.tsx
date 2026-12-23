import type { Metadata } from "next";
import { DownloaderView } from "@/components/downloader/downloader-view";
import { isPlatformId } from "@/lib/downloader/platforms";

export const metadata: Metadata = {
  title: "All Downloader",
  description:
    "Satu kolom untuk 18 platform: tempel tautan, platform dikenali otomatis. Preview, pilihan format, dan riwayat unduhan tersimpan di perangkat.",
};

type PageProps = {
  searchParams: Promise<{ platform?: string | string[] }>;
};

export default async function DownloaderPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const raw = Array.isArray(params.platform) ? params.platform[0] : params.platform;
  const initialPlatform = isPlatformId(raw) ? raw : null;

  return <DownloaderView initialPlatform={initialPlatform} />;
}
