import { redirect } from "next/navigation";
import { PLATFORM_IDS } from "@/lib/downloader/platforms";

export const dynamicParams = false;

type PageProps = { params: Promise<{ platform: string }> };

export function generateStaticParams() {
  return PLATFORM_IDS.map((platform) => ({ platform }));
}

/** Alamat lama /tools/downloader/<platform> diarahkan ke All Downloader dengan platform terpilih. */
export default async function PlatformDownloaderPage({ params }: PageProps) {
  const { platform } = await params;
  redirect(`/tools/downloader?platform=${encodeURIComponent(platform)}`);
}
