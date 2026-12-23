import {
  AtSign,
  BookHeart,
  Camera,
  CirclePlay,
  Cloud,
  Disc3,
  Feather,
  HardDriveDownload,
  MessageCircle,
  Music,
  Music2,
  Palette,
  Pin,
  Radio,
  Rss,
  ThumbsUp,
  Tv,
  Wand,
  type LucideIcon,
} from "lucide-react";
import type { PlatformId } from "@/lib/downloader/platforms";

const ICONS: Record<PlatformId, LucideIcon> = {
  tiktok: Music2,
  instagram: Camera,
  youtube: CirclePlay,
  twitter: Feather,
  spotify: Disc3,
  bilibili: Tv,
  douyin: Music,
  rednote: BookHeart,
  threads: AtSign,
  pinterest: Pin,
  applemusic: Music,
  facebook: ThumbsUp,
  bandcamp: Radio,
  pixiv: Palette,
  reddit: MessageCircle,
  terabox: HardDriveDownload,
  soundcloud: Cloud,
  weibo: Rss,
};

export function PlatformIcon({
  platform,
  size = 14,
  className,
}: {
  platform: PlatformId | null;
  size?: number;
  className?: string;
}) {
  const Icon = platform ? ICONS[platform] : Wand;
  return <Icon size={size} strokeWidth={1.8} className={className} />;
}
