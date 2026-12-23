import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DownloaderView } from "@/components/downloader/downloader-view";
import { PRESET_PLATFORMS, PLATFORM_MAP, isPlatformId } from "@/lib/downloader/platforms";

export const dynamicParams = false;

type PageProps = { params: Promise<{ platform: string }> };

export function generateStaticParams() {
  return PRESET_PLATFORMS.map((platform) => ({ platform: platform.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { platform } = await params;
  if (!isPlatformId(platform)) return { title: "Media Downloader" };
  const info = PLATFORM_MAP[platform];
  return {
    title: `${info.label} Downloader`,
    description: `Unduh media ${info.label}. ${info.note}`,
  };
}

export default async function PlatformDownloaderPage({ params }: PageProps) {
  const { platform } = await params;
  if (!isPlatformId(platform) || !PLATFORM_MAP[platform]?.preset) notFound();

  return <DownloaderView preset={platform} />;
}
